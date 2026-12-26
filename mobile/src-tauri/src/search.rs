//! Finding a text by the words in it (ADR-0030). A phone's library is small enough to be read
//! through while somebody types, so there's no index, and no second copy of anybody's words.

use std::collections::BTreeMap;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use bismillah_text::decode;
use icu_normalizer::DecomposingNormalizerBorrowed;
use icu_properties::CodePointMapData;
use icu_properties::props::{BidiClass, GeneralCategory, GeneralCategoryGroup};
use serde::Serialize;

use crate::store::Document;
use crate::writing::{files, is_stamp, removed_name, shortened, without_marks};

/// What words are compared without, as well as case, accents and vocalisation: the IJMES letters
/// ʿ and ʾ, apostrophes and tatweel, as names are (src/core/fuzzy.ts), the Qur'an's small waw and
/// yeh, and Markdown's marks.
const SKIPPED: [char; 12] = [
    '\u{2bf}', '\u{2be}', '\u{2bb}', '\u{2018}', '\u{2019}', '\'', '\u{640}', '\u{6e5}', '\u{6e6}',
    '*', '_', '`',
];
/// How many words are shown before the first one that was found.
const BEFORE: usize = 3;

/// Where a text has the words.
#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Found {
    /// The line they're in, from a little before them.
    line: String,
    /// The words themselves, whole, in UTF-16 code units, as the page counts.
    from: usize,
    to: usize,
}

/// The texts that have all of these words, by the name of their file without its ending. A verse
/// can be typed in everyday spelling, which counts only while nothing has the words as they are.
/// Only what the contents list can be found, or a text that nobody sees would stand in the way.
pub fn texts(root: &Path, prints: &[Document], typed: &str) -> io::Result<BTreeMap<String, Found>> {
    let query = Query::new(typed, folded);
    let loose = Query::new(typed, loosely);
    let mut kept = named(&root.join("writing"), |name| {
        name.strip_suffix(".md").is_some_and(is_stamp)
    })?;
    // Of a print that came more than once it's the newest.
    let newest = prints.iter().filter_map(|print| print.versions.first());
    kept.extend(newest.map(|version| {
        let file = root.join("received").join(&version.digest);
        (version.digest.clone(), file)
    }));
    let removed = named(&root.join("removed"), |name| removed_name(name).is_some())?;
    let mut found = BTreeMap::new();
    for texts in [kept, removed] {
        let mut some = query.look(&texts);
        if some.is_empty() && loose.phrase != query.phrase {
            some = loose.look(&texts);
        }
        found.append(&mut some);
    }
    Ok(found)
}

/// The files in a folder that are texts, each with its name without the ending.
fn named(folder: &Path, is_text: fn(&str) -> bool) -> io::Result<Vec<(String, PathBuf)>> {
    let texts = files(folder)?.into_iter().filter(|(name, _)| is_text(name));
    Ok(texts
        .map(|(name, file)| (name.trim_end_matches(".md").to_owned(), file.path()))
        .collect())
}

/// A copy to compare, with one space between its words. The text itself is never changed by it.
type Fold = fn(&str) -> String;

struct Query {
    fold: Fold,
    phrase: String,
}

impl Query {
    fn new(typed: &str, fold: Fold) -> Self {
        let phrase = fold(typed).trim_end().to_owned();
        Self { fold, phrase }
    }

    fn words(&self) -> impl Iterator<Item = &str> {
        self.phrase.split_whitespace()
    }

    /// One that can't be read just now isn't found, and doesn't keep the others from it.
    fn look(&self, texts: &[(String, PathBuf)]) -> BTreeMap<String, Found> {
        if self.phrase.is_empty() {
            return BTreeMap::new();
        }
        let find = |(name, file): &(String, PathBuf)| {
            let place = self.find(&decode(&fs::read(file).ok()?).text)?;
            Some((name.clone(), place))
        };
        texts.iter().filter_map(find).collect()
    }

    /// The first line that has the words as they were typed, or else the one with most of them.
    fn find(&self, text: &str) -> Option<Found> {
        let mut missing: Vec<&str> = self.words().collect();
        let mut most = 0;
        let mut best = (0, "");
        let mut start = 0;
        for line in text.split('\n') {
            let compared = (self.fold)(line);
            if compared.contains(&self.phrase) {
                return Some(self.found(text, start, line));
            }
            let count = self.words().filter(|word| compared.contains(word)).count();
            if count > most {
                most = count;
                best = (start, line);
            }
            missing.retain(|word| !compared.contains(word));
            start += line.len() + 1;
        }
        let (start, line) = best;
        missing.is_empty().then(|| self.found(text, start, line))
    }

    fn found(&self, text: &str, start: usize, line: &str) -> Found {
        let all = self.split(line);
        let (first, last) = self.place(&all);
        // Neither quotes nor commas belong to a word, but the marks on its last letter do.
        let beside = |c: char| !c.is_alphanumeric() && !is_mark(c);
        let from = all.get(first).map_or(0, |word| {
            word.at + word.written.len() - word.written.trim_start_matches(beside).len()
        });
        let to = all.get(last).map_or(0, |word| {
            word.at + word.written.trim_end_matches(beside).len()
        });
        let counted = |to: usize| {
            text.get(..start + to)
                .unwrap_or(text)
                .encode_utf16()
                .count()
        };
        Found {
            line: self.excerpt(line),
            from: counted(from),
            to: counted(to.max(from)),
        }
    }

    /// A line as it reads, without its Markdown. A long one begins shortly before what was found,
    /// or that would be out of sight, and shows where it was cut.
    fn excerpt(&self, line: &str) -> String {
        let line = without_marks(line);
        let all = self.split(&line);
        let first = self.place(&all).0.saturating_sub(BEFORE);
        let from = all.get(first).map_or(0, |word| word.at);
        let rest = line.get(from..).unwrap_or(&line);
        let shown = shortened(rest);
        // Without its beginning, the line would run the way of whatever it now begins with.
        let before = match (first, runs_left(&line)) {
            (0, _) => "",
            (_, false) => "\u{200e}… ",
            (_, true) => "\u{200f}… ",
        };
        let after = if shown.len() < rest.len() { " …" } else { "" };
        format!("{before}{shown}{after}")
    }

    /// The words of a line. A pause sign that stands by itself in a verse isn't one.
    fn split<'a>(&self, line: &'a str) -> Vec<Word<'a>> {
        let mut next = 0;
        line.split_inclusive(char::is_whitespace)
            .map(|piece| {
                let at = next;
                next += piece.len();
                let written = piece.trim_end();
                let compared = (self.fold)(written);
                Word {
                    at,
                    written,
                    compared,
                }
            })
            .filter(|word| !word.compared.is_empty())
            .collect()
    }

    /// The first and the last of a line's words that are what's searched for: all of it in a row,
    /// or else the first of them that has some of it.
    fn place(&self, all: &[Word]) -> (usize, usize) {
        let compared: Vec<&str> = all.iter().map(|word| word.compared.as_str()).collect();
        if let Some((before, _)) = compared.join(" ").split_once(&self.phrase) {
            let first = before.matches(' ').count();
            return (first, first + self.phrase.matches(' ').count());
        }
        let has = |one: &&str| self.words().any(|word| one.contains(word));
        let first = compared.iter().position(has).unwrap_or(0);
        (first, first)
    }
}

struct Word<'a> {
    /// Where it begins in its line.
    at: usize,
    written: &'a str,
    compared: String,
}

pub fn folded(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut add = |c: char| {
        if !c.is_whitespace() {
            if !SKIPPED.contains(&c) {
                out.push(c);
            }
        } else if !out.is_empty() && !out.ends_with(' ') {
            out.push(' ');
        }
    };
    if text.is_ascii() {
        // Most of a Latin text has nothing to take apart, and this is several times as fast.
        text.chars().for_each(|c| add(c.to_ascii_lowercase()));
    } else {
        DecomposingNormalizerBorrowed::new_nfd()
            .normalize_iter(text.chars())
            .filter(|&c| !is_mark(c))
            // Alef wasla is an alef.
            .map(|c| if c == '\u{671}' { '\u{627}' } else { c })
            .flat_map(char::to_lowercase)
            .for_each(add);
    }
    out
}

/// The Qur'an often writes a long a as a small sign over the letter before it, or over a waw, where
/// everyday spelling has an alef. So here neither counts.
fn loosely(text: &str) -> String {
    folded(&text.replace("\u{648}\u{670}", "")).replace('\u{627}', "")
}

/// Whether a line runs from right to left, which its first letter decides, as on the page.
fn runs_left(line: &str) -> bool {
    let classes = CodePointMapData::<BidiClass>::new();
    line.chars()
        .find_map(|c| match classes.get(c) {
            BidiClass::LeftToRight => Some(false),
            BidiClass::RightToLeft | BidiClass::ArabicLetter => Some(true),
            _ => None,
        })
        .unwrap_or(false)
}

/// Whether it's written over, under or around a letter: vowels, accents, small Qur'anic signs.
fn is_mark(c: char) -> bool {
    GeneralCategoryGroup::Mark.contains(CodePointMapData::<GeneralCategory>::new().get(c))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::store::{About, Library, hex};

    const LETTER: &str = "# To my son\n\nI don’t know how to say this, so I’ll say it badly.\n\nYou said eight. At nine I rang **Yusuf’s** mother, and then I rang her again.\n";
    const TAFSIR: &str = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\nal-Ṭabarī’s ʿilm, on «أَمَانَةٌ»";
    const VERSES: &str =
        "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ\nذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ\nوَيُقِيمُونَ ٱلصَّلَوٰةَ وَلَهُۥ مَا سَكَنَ";

    fn found(text: &str, typed: &str) -> Option<Found> {
        Query::new(typed, folded).find(text)
    }

    /// The words that would be marked on the page.
    fn marked(text: &str, Found { from, to, .. }: Found) -> String {
        String::from_utf16(&text.encode_utf16().collect::<Vec<_>>()[from..to]).unwrap()
    }

    fn line(text: &str, typed: &str) -> String {
        found(text, typed).unwrap().line
    }

    #[test]
    fn finds_words_whatever_their_case_accents_and_marks() {
        for (text, typed, words) in [
            (LETTER, "MOTHER", "mother"),
            (LETTER, " dont  know ", "don’t know"),
            (LETTER, "don't", "don’t"),
            (LETTER, "yusufs mother", "Yusuf’s** mother"),
            (TAFSIR, "tabari", "al-Ṭabarī’s"),
            (TAFSIR, "Ṭabarīs ilm", "al-Ṭabarī’s ʿilm"),
            (TAFSIR, "بسم الله", "بِسْمِ ٱللَّهِ"),
            (TAFSIR, "رَحِيم", "ٱلرَّحِيمِ"),
            (TAFSIR, "امانة", "أَمَانَةٌ"),
            ("e\u{301}t\u{e9}", "\u{e9}te\u{301}", "e\u{301}t\u{e9}"),
            // The Qur'an's pause signs and small letters are no words of their own.
            (VERSES, "لا ريب فيه هدى", "لَا رَيْبَ ۛ فِيهِ ۛ هُدًى"),
            (VERSES, "وله ما", "وَلَهُۥ مَا"),
        ] {
            assert_eq!(marked(text, found(text, typed).unwrap()), words, "{typed}");
        }
        assert_eq!(found(LETTER, "bread"), None);
        // All of them have to be there, wherever they are.
        assert!(found(LETTER, "son mother").is_some());
        assert_eq!(found(LETTER, "son bread"), None);
    }

    #[test]
    fn finds_a_verse_that_is_typed_in_everyday_spelling() {
        for (typed, words) in [
            ("رب العالمين", "رَبِّ ٱلْعَٰلَمِينَ"),
            ("ذلك الكتاب", "ذَٰلِكَ ٱلْكِتَٰبُ"),
            ("ويقيمون الصلاة", "وَيُقِيمُونَ ٱلصَّلَوٰةَ"),
        ] {
            assert_eq!(found(VERSES, typed), None, "{typed}");
            let loose = Query::new(typed, loosely).find(VERSES).unwrap();
            assert_eq!(marked(VERSES, loose), words, "{typed}");
        }
    }

    #[test]
    fn takes_the_words_as_they_were_typed_over_the_same_ones_apart() {
        let text = "In time the end came, or so it seemed.\n\nThat was it, in the end.";
        let place = found(text, "in the end").unwrap();
        assert_eq!(place.from, 53);
        assert_eq!(marked(text, place), "in the end");
        // They're in no line together, so it's the one with most of them.
        let apart = found(text, "came time was").unwrap();
        assert_eq!(apart.line, "In time the end came, or so it seemed.");
        assert_eq!(marked(text, apart), "time");
        // Counted as the page counts, in which this letter is two.
        assert_eq!(found("𝄞\nb", "b").unwrap().from, 3);
        // There's nothing to mark in what is no word.
        assert_eq!(marked("a — b", found("a — b", "—").unwrap()), "");
    }

    #[test]
    fn shows_the_line_without_its_markdown_from_shortly_before() {
        assert_eq!(
            line(LETTER, "yusufs mother"),
            "\u{200e}… nine I rang Yusuf’s mother, and then I rang her again."
        );
        assert_eq!(line(LETTER, "son"), "To my son");
        assert_eq!(line(TAFSIR, "ilm"), "al-Ṭabarī’s ʿilm, on «أَمَانَةٌ»");
        // It still runs the way it did.
        let said = "And he said to them: رَبِّ ٱلْعَٰلَمِينَ, as always.";
        let cut = Query::new("العالمين", loosely).find(said).unwrap();
        assert_eq!(cut.line, "\u{200e}… to them: رَبِّ ٱلْعَٰلَمِينَ, as always.");
        // A verse is shown with all its signs.
        assert_eq!(line(VERSES, "هدى"), "\u{200f}… لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ");
        let long = format!("{} bread {}", "word ".repeat(40), "after ".repeat(40));
        let line = line(&long, "bread");
        assert!(line.starts_with("\u{200e}… word word word"), "{line}");
        assert!(line.ends_with("after …"), "{line}");
        assert!(line.chars().count() <= 85, "{line}");
    }

    fn scratch(test: &str) -> PathBuf {
        let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("target/search-tests")
            .join(test);
        let _ = fs::remove_dir_all(&root);
        root
    }

    fn write(root: &Path, texts: &[(&str, &str)]) {
        for (path, words) in texts {
            let path = root.join(path);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(path, words).unwrap();
        }
    }

    /// Keeps a print as it arrives, and returns the digest that it goes by.
    fn print(root: &Path, digest: u8, name: &str, words: &str, received_ms: u64) -> String {
        let about = About {
            name: name.to_owned(),
            selection: false,
            received_ms,
        };
        let digest = [digest; 32];
        let library = Library::new(root);
        library.keep(&digest, words.as_bytes(), &about).unwrap();
        hex(&digest)
    }

    fn names(root: &Path, typed: &str) -> Vec<String> {
        let prints = Library::new(root).list().unwrap();
        texts(root, &prints, typed).unwrap().into_keys().collect()
    }

    #[test]
    fn looks_through_every_folder_and_past_what_is_not_a_text() {
        let root = scratch("folders");
        assert!(names(&root, "bread").is_empty());
        let (own, gone) = ("019a00000001", "019a00000003.019a00000004");
        write(
            &root,
            &[
                (&format!("writing/{own}.md"), "She baked bread.\r\nBread!"),
                (&format!("writing/{own}.json"), "bread"),
                ("writing/019a00000002.md", "nothing"),
                (&format!("writing/.{own}.md.part"), "bread"),
                ("writing/bread.md", "bread"),
                (&format!("removed/{gone}.md"), "bread"),
                ("received/bread", "bread"),
            ],
        );
        let digest = print(&root, 0xab, "a.md", "\u{feff}one\r\ntwo\r\nbread", 1);
        assert_eq!(names(&root, " bread "), [own, gone, &digest]);
        // A line break is one place, however many bytes it takes.
        let found = texts(&root, &Library::new(&root).list().unwrap(), "bread").unwrap();
        assert_eq!((found[own].from, found[&digest].from), (10, 8));
        for nothing in ["  ", "ʿ", "ا", ""] {
            assert!(names(&root, nothing).is_empty(), "{nothing}");
        }
    }

    #[test]
    fn a_verse_is_found_whatever_an_older_print_or_a_removed_text_has() {
        let root = scratch("spelling");
        let older = print(&root, 1, "verse.md", "رب العالمين", 1);
        assert_eq!(names(&root, "العالمين"), [older]);
        // Printed again, with its own spelling. The one before isn't in the contents any more.
        let newer = print(&root, 2, "verse.md", "رَبِّ ٱلْعَٰلَمِينَ", 100_000);
        assert_eq!(names(&root, "العالمين"), [newer.as_str()]);
        let gone = "019a00000003.019a00000004";
        write(&root, &[(&format!("removed/{gone}.md"), "العالمين")]);
        assert_eq!(names(&root, "العالمين"), [gone, newer.as_str()]);
    }
}
