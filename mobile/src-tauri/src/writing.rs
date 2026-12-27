//! The writer's own texts (ADR-0027), as plain Markdown files. `writing/<id>.md` holds a
//! text, and `writing/<id>.json` its note, if there's anything to say of it: which received
//! text it's a copy of, and the folder it's kept in (`folders.rs`).
//! `removed/<id>.<when>.md` is a text the writer removed, kept a month to be put back.
//!
//! An ID is the moment its text was begun, in hex. A title is only ever read from a text and
//! shown, and a folder is a word in a note, so nothing the writer types becomes a path here,
//! and every one is built from hex.
//! Only the copy that another app is given has a title for its name (`share.rs`).
//! The contract is the desktop's (ARCHITECTURE.md §5): the exact words, in the same kind of
//! bytes as before, through a write that leaves the old text or the new one and never half.
//! Only this app can reach its folder, so there are no outside changes to look for.

use std::collections::{HashMap, HashSet};
use std::fs::{self, File};
use std::io::{self, Read as _};
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use bismillah_text::{Decoded, LineEnding, SaveError, decode, encode};
use icu_properties::CodePointMapData;
use icu_properties::props::{GeneralCategory, GeneralCategoryGroup};
use serde::{Deserialize, Serialize};

use crate::folders::Folders;
use crate::settings::lenient;
use crate::store;

/// How long a removed text can be put back, as on the desktop's recovery copies.
const KEPT_MS: u64 = 30 * 24 * 60 * 60 * 1000;
/// Enough of a text to find its first line in, past any frontmatter.
const HEAD_BYTES: usize = 4096;
/// More than a phone's row can show.
const TITLE_CHARS: usize = 80;

/// The received text a copy was made from. That one stays as it came.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Origin {
    /// `None` if the received text's name was already lost.
    pub name: Option<String>,
    pub digest: String,
}

/// What a text's own file can't say of it. A lost or damaged note costs this, never the text.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
struct Note {
    #[serde(flatten)]
    copy_of: Option<Origin>,
    /// The key of its folder.
    #[serde(
        default,
        deserialize_with = "lenient",
        skip_serializing_if = "Option::is_none"
    )]
    folder: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Text {
    pub id: String,
    /// `None` for a text with no words in it.
    pub title: Option<String>,
    pub edited_ms: Option<u64>,
    pub copy_of: Option<Origin>,
    /// The name of its folder, if it's in one.
    pub folder: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Removed {
    pub id: String,
    pub title: Option<String>,
    pub removed_ms: u64,
}

#[derive(Debug, Default, PartialEq, Eq, Serialize)]
pub struct Listing {
    /// Last edited first.
    pub texts: Vec<Text>,
    /// Last removed first.
    pub removed: Vec<Removed>,
    /// The names of all folders, in no order.
    pub folders: Vec<String>,
}

/// A text as it's about to be written in.
#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Opened {
    pub id: String,
    /// With `\n` line breaks. Where they were of more than one kind, the next save makes them one.
    pub text: String,
    pub title: Option<String>,
    pub copy_of: Option<Origin>,
    pub folder: Option<String>,
}

/// What a text's words don't say about its bytes. Only a copy of a received text can have
/// brought anything but `OURS`.
#[derive(Clone, Copy)]
struct Kind {
    line_ending: LineEnding,
    bom: bool,
}

impl Kind {
    const OURS: Self = Self {
        line_ending: LineEnding::Lf,
        bom: false,
    };

    fn of(decoded: &Decoded) -> Self {
        Self {
            line_ending: decoded.line_ending,
            bom: decoded.bom,
        }
    }
}

pub struct Writing {
    root: PathBuf,
    texts: PathBuf,
    removed: PathBuf,
    /// How each text was when it was begun or last opened, as on the desktop. Its file can't
    /// say any more once its last line break is deleted, and an undo brings that back.
    kinds: HashMap<String, Kind>,
}

impl Writing {
    pub fn new(root: &Path) -> Self {
        Self {
            root: root.to_owned(),
            texts: root.join("writing"),
            removed: root.join("removed"),
            kinds: HashMap::new(),
        }
    }

    fn text(&self, id: &str) -> Result<PathBuf, SaveError> {
        if !is_stamp(id) {
            return Err(SaveError::Outside);
        }
        Ok(self.texts.join(format!("{id}.md")))
    }

    fn note(&self, id: &str) -> PathBuf {
        self.texts.join(format!("{id}.json"))
    }

    /// Begins a text, in this folder if one is named.
    pub fn create(
        &mut self,
        text: &str,
        folder: Option<&str>,
        now_ms: u64,
    ) -> Result<String, SaveError> {
        let id = self
            .key_of(folder.and_then(folder_name))
            .and_then(|folder| {
                let copy_of = None;
                self.begin(text.as_bytes(), &Note { copy_of, folder }, now_ms)
            })
            .map_err(|e| SaveError::from_io(&e))?;
        self.kinds.insert(id.clone(), Kind::OURS);
        Ok(id)
    }

    /// Makes a received text's bytes into one of the writer's own, to be edited there. It's
    /// kept in the folder that the received one has on the stick. There's only ever the one copy,
    /// so whoever comes back to edit finds what they wrote.
    pub fn copy(&self, bytes: &[u8], origin: &Origin, now_ms: u64) -> Result<String, SaveError> {
        let texts = self.list(now_ms).map_err(|e| SaveError::from_io(&e))?.texts;
        let of = |text: &Text| text.copy_of.as_ref().map(|of| &of.digest) == Some(&origin.digest);
        if let Some(copy) = texts.into_iter().find(of) {
            return Ok(copy.id);
        }
        if !decode(bytes).utf8 {
            return Err(SaveError::NotUtf8);
        }
        self.key_of(origin.name.as_deref().and_then(top_folder))
            .and_then(|folder| {
                let copy_of = Some(origin.clone());
                self.begin(bytes, &Note { copy_of, folder }, now_ms)
            })
            .map_err(|e| SaveError::from_io(&e))
    }

    /// Puts a new text on the disk, under an ID that nothing here has had, whatever the clock
    /// says. The note goes first, because a copy that has lost its origin can't be told from a
    /// text begun here, and a note without a text is nothing.
    fn begin(&self, bytes: &[u8], note: &Note, now_ms: u64) -> io::Result<String> {
        fs::create_dir_all(&self.texts)?;
        let id = self.fresh(now_ms)?;
        let text = self.texts.join(format!("{id}.md"));
        self.write_note(&id, note)
            .and_then(|()| store::replace(&self.texts, &text, bytes))
            .inspect_err(|_| {
                // Either may have got its name before its folder failed.
                for half in [&text, &self.note(&id)] {
                    let _ = fs::remove_file(half);
                }
            })?;
        Ok(id)
    }

    /// A text that there's nothing to say of has no note.
    fn write_note(&self, id: &str, note: &Note) -> io::Result<()> {
        let path = self.note(id);
        if *note != Note::default() {
            let json = serde_json::to_vec(note).map_err(io::Error::other)?;
            return store::replace(&self.texts, &path, &json);
        }
        match fs::remove_file(&path) {
            Ok(()) => sync(&self.texts),
            Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
            Err(error) => Err(error),
        }
    }

    /// Keeps a text in this folder, or in none, and says which it is by now. That isn't an
    /// edit, so the text's own file isn't touched.
    pub fn file(&self, id: &str, folder: Option<&str>) -> Result<Option<String>, SaveError> {
        fs::metadata(self.text(id)?).map_err(|e| missing(&e))?;
        // A note that can't be read just now may hold an origin, so it isn't written over.
        let mut note = store::read_json::<Note>(&self.note(id))
            .map_err(|e| SaveError::from_io(&e))?
            .unwrap_or_default();
        let named = folder.map(folder_name);
        // A name with nothing to see in it changes nothing, and doesn't take the text out.
        if named != Some(None) {
            note.folder = self
                .key_of(named.flatten())
                .map_err(|e| SaveError::from_io(&e))?;
            self.write_note(id, &note)
                .map_err(|e| SaveError::from_io(&e))?;
        }
        Ok(self.name_of(note.folder))
    }

    /// The key of the folder with this name, which is there from now on.
    fn key_of(&self, name: Option<String>) -> io::Result<Option<String>> {
        name.map(|name| self.with_folders(|folders| Ok(folders.key(&name))))
            .transpose()
    }

    /// What the folder with this key goes by.
    fn name_of(&self, key: Option<String>) -> Option<String> {
        let key = key?;
        match Folders::load(&self.root) {
            Ok(folders) => folders.name(&key),
            Err(_) => Some(key),
        }
    }

    /// Changes the folders, and writes them if they aren't as they were.
    fn with_folders<T>(&self, change: impl FnOnce(&mut Folders) -> io::Result<T>) -> io::Result<T> {
        let before = Folders::load(&self.root)?;
        let mut folders = before.clone();
        let done = change(&mut folders)?;
        if folders != before {
            folders.save(&self.root)?;
        }
        Ok(done)
    }

    /// Makes a folder that nothing is in yet, and says what it's called. If there's one of that
    /// name it's that one, and a name with nothing to see in it makes none.
    pub fn add_folder(&self, name: &str) -> Result<Option<String>, SaveError> {
        self.key_of(folder_name(name))
            .map(|key| self.name_of(key))
            .map_err(|e| SaveError::from_io(&e))
    }

    /// Calls a folder something else, and says what. No text is touched by that.
    pub fn rename_folder(&self, from: &str, to: &str) -> Result<String, SaveError> {
        let Some(to) = folder_name(to) else {
            return Ok(from.to_owned());
        };
        self.with_folders(|folders| {
            let renamed = folders.rename(from, &to);
            renamed
                .then_some(to)
                .ok_or_else(|| io::ErrorKind::AlreadyExists.into())
        })
        .map_err(|e| SaveError::from_io(&e))
    }

    /// Takes a folder away and never a text: whatever was in it is in none.
    pub fn delete_folder(&self, name: &str) -> Result<(), SaveError> {
        self.with_folders(|folders| {
            folders.delete(name);
            Ok(())
        })
        .map_err(|e| SaveError::from_io(&e))
    }

    /// Takes that back, with the texts that were in it.
    pub fn restore_folder(&self, name: &str) -> Result<(), SaveError> {
        self.with_folders(|folders| {
            folders.restore(name);
            Ok(())
        })
        .map_err(|e| SaveError::from_io(&e))
    }

    /// The first ID from `from_ms` on that has neither a text nor a note.
    fn fresh(&self, from_ms: u64) -> io::Result<String> {
        let mut at = from_ms;
        loop {
            let id = stamp(at);
            let text = self.texts.join(format!("{id}.md"));
            if !text.try_exists()? && !self.note(&id).try_exists()? {
                return Ok(id);
            }
            at = at.wrapping_add(1);
        }
    }

    pub fn open(&mut self, id: &str) -> Result<Opened, SaveError> {
        let bytes = fs::read(self.text(id)?).map_err(|e| missing(&e))?;
        let decoded = decode(&bytes);
        // Never one of ours, so the file is damaged. Its bytes stay as they are.
        if !decoded.utf8 {
            return Err(SaveError::NotUtf8);
        }
        self.kinds.insert(id.to_owned(), Kind::of(&decoded));
        let Note { copy_of, folder } = self.about(id);
        Ok(Opened {
            id: id.to_owned(),
            title: title(&beginning(&bytes)),
            text: decoded.text,
            copy_of,
            folder: self.name_of(folder),
        })
    }

    /// A text's title and its very bytes, for another app (ADR-0028).
    pub fn read(&self, id: &str) -> Result<(Option<String>, Vec<u8>), SaveError> {
        let bytes = fs::read(self.text(id)?).map_err(|e| missing(&e))?;
        Ok((title(&beginning(&bytes)), bytes))
    }

    /// Writes the words on the page, with the line endings and BOM the text was opened with.
    /// A text that is gone is written anew, because the page may be the last place its words
    /// are.
    pub fn save(&self, id: &str, text: &str) -> Result<(), SaveError> {
        let path = self.text(id)?;
        let before = match fs::read(&path) {
            Ok(bytes) => Some(bytes),
            Err(error) if error.kind() == io::ErrorKind::NotFound => None,
            Err(error) => return Err(SaveError::from_io(&error)),
        };
        let on_disk = match before.as_deref().map(decode) {
            Some(Decoded { utf8: false, .. }) => return Err(SaveError::NotUtf8),
            Some(decoded) => Kind::of(&decoded),
            None => Kind::OURS,
        };
        let Kind { line_ending, bom } = self.kinds.get(id).copied().unwrap_or(on_disk);
        // A BOM alone isn't a text, so an emptied one has no bytes at all.
        let bytes = encode(text, line_ending, bom && !text.is_empty());
        // Writing the same bytes again would say that it was edited now. But the write that
        // put them there may have failed after its rename, at the folder.
        if before.as_ref() == Some(&bytes) {
            return sync(&self.texts).map_err(|e| SaveError::from_io(&e));
        }
        fs::create_dir_all(&self.texts).map_err(|e| SaveError::from_io(&e))?;
        store::replace(&self.texts, &path, &bytes).map_err(|e| SaveError::from_io(&e))
    }

    /// Takes a text out of the list. One rename does it, so a kill leaves it in one place.
    /// An empty one has nothing to put back, so it goes at once.
    pub fn remove(&self, id: &str, now_ms: u64) -> Result<(), SaveError> {
        let text = self.text(id)?;
        if fs::metadata(&text).map_err(|e| missing(&e))?.len() == 0 {
            fs::remove_file(&text).map_err(|e| SaveError::from_io(&e))?;
            let _ = fs::remove_file(self.note(id));
            return Ok(());
        }
        fs::create_dir_all(&self.removed).map_err(|e| SaveError::from_io(&e))?;
        let mut at = now_ms;
        let mut to = self.removed_text(id, at);
        while to.try_exists().map_err(|e| SaveError::from_io(&e))? {
            at = at.wrapping_add(1);
            to = self.removed_text(id, at);
        }
        self.move_text(&text, &to)
    }

    /// Puts a removed text back, and says under which ID: another text may have its own.
    pub fn restore(&self, id: &str, removed_ms: u64) -> Result<String, SaveError> {
        let mut to = self.text(id)?;
        let mut back = id.to_owned();
        fs::create_dir_all(&self.texts).map_err(|e| SaveError::from_io(&e))?;
        if to.try_exists().map_err(|e| SaveError::from_io(&e))? {
            back = self.fresh(removed_ms).map_err(|e| SaveError::from_io(&e))?;
            to = self.text(&back)?;
        }
        self.move_text(&self.removed_text(id, removed_ms), &to)?;
        Ok(back)
    }

    fn removed_text(&self, id: &str, removed_ms: u64) -> PathBuf {
        self.removed.join(format!("{id}.{}.md", stamp(removed_ms)))
    }

    /// The caller has checked that `to` is free, and keeps other writers out. After the
    /// rename the text is moved, whatever becomes of the folders: if they can't be synced, a
    /// power cut may move it back, and no word is lost either way.
    fn move_text(&self, from: &Path, to: &Path) -> Result<(), SaveError> {
        fs::rename(from, to).map_err(|e| missing(&e))?;
        for folder in [&self.texts, &self.removed] {
            let _ = sync(folder);
        }
        Ok(())
    }

    /// Everything the writer has here. What a killed write left behind is cleared, and so is
    /// a text removed more than a month ago. The caller keeps other writers out.
    pub fn list(&self, now_ms: u64) -> io::Result<Listing> {
        store::sweep(&self.texts);
        let known = Folders::load(&self.root);
        let mut folders = known.as_ref().cloned().unwrap_or_default();
        let mut noted = HashSet::new();
        let mut listing = Listing::default();
        for (name, file) in files(&self.texts)? {
            let Some(id) = name.strip_suffix(".md").filter(|id| is_stamp(id)) else {
                continue;
            };
            let Note { copy_of, folder } = self.about(id);
            listing.texts.push(Text {
                id: id.to_owned(),
                title: head(&file.path()).as_deref().and_then(title),
                edited_ms: edited_ms(&file),
                copy_of,
                folder: folder.and_then(|key| {
                    folders.adopt(&key);
                    let name = folders.name(&key);
                    noted.insert(key);
                    name
                }),
            });
        }
        for (name, file) in files(&self.removed)? {
            let Some((id, removed_ms)) = removed_name(&name) else {
                continue;
            };
            if now_ms.saturating_sub(removed_ms) > KEPT_MS {
                if fs::remove_file(file.path()).is_ok()
                    && !self.texts.join(format!("{id}.md")).exists()
                {
                    let _ = fs::remove_file(self.note(id));
                }
                continue;
            }
            noted.extend(self.about(id).folder);
            listing.removed.push(Removed {
                id: id.to_owned(),
                title: head(&file.path()).as_deref().and_then(title),
                removed_ms,
            });
        }
        folders.forget(|key| noted.contains(key));
        listing.folders = folders.names();
        // If this fails it's done the next time, and the names are the same until then.
        if known.is_ok_and(|known| known != folders) {
            let _ = folders.save(&self.root);
        }
        listing
            .texts
            .sort_by(|a, b| b.edited_ms.cmp(&a.edited_ms).then_with(|| b.id.cmp(&a.id)));
        listing.removed.sort_by(|a, b| {
            b.removed_ms
                .cmp(&a.removed_ms)
                .then_with(|| b.id.cmp(&a.id))
        });
        Ok(listing)
    }

    fn about(&self, id: &str) -> Note {
        store::read_json(&self.note(id))
            .ok()
            .flatten()
            .unwrap_or_default()
    }
}

/// A folder's name as it's listed: a few words on one line. On the stick a "/" stands between a
/// folder and one inside it, so there's none in a name. `None` if there's nothing left to see.
fn folder_name(name: &str) -> Option<String> {
    let words = name
        .split(|c: char| c == '/' || c.is_control() || c.is_whitespace())
        .filter(|word| !word.is_empty())
        .collect::<Vec<_>>()
        .join(" ");
    let name = shortened(&words);
    let seen = GeneralCategoryGroup::Letter
        .union(GeneralCategoryGroup::Number)
        .union(GeneralCategoryGroup::Punctuation)
        .union(GeneralCategoryGroup::Symbol);
    let category = CodePointMapData::<GeneralCategory>::new();
    name.chars()
        .any(|c| seen.contains(category.get(c)))
        .then_some(name)
}

/// The outermost folder in the path that a print came with.
fn top_folder(path: &str) -> Option<String> {
    let (folder, file) = path.split_once('/')?;
    folder_name(folder).filter(|_| !file.is_empty())
}

/// A moment as twelve hex digits, which sort as time does until the year 10889.
pub fn stamp(ms: u64) -> String {
    format!("{:012x}", ms & 0xffff_ffff_ffff)
}

/// Twelve lower-case hex digits and nothing else, so it can't name anything but a text.
pub fn is_stamp(id: &str) -> bool {
    id.len() == 12 && id.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

pub fn removed_name(name: &str) -> Option<(&str, u64)> {
    let (id, when) = name.strip_suffix(".md")?.split_once('.')?;
    (is_stamp(id) && is_stamp(when)).then_some(())?;
    Some((id, u64::from_str_radix(when, 16).ok()?))
}

/// The files in a folder whose names are text. A folder that isn't there yet holds none.
pub fn files(folder: &Path) -> io::Result<Vec<(String, fs::DirEntry)>> {
    let entries = match fs::read_dir(folder) {
        Ok(entries) => entries,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(error),
    };
    let mut files = Vec::new();
    for entry in entries {
        let entry = entry?;
        if let Ok(name) = entry.file_name().into_string() {
            files.push((name, entry));
        }
    }
    Ok(files)
}

/// A rename is only certain once its folder is on the disk, too.
fn sync(folder: &Path) -> io::Result<()> {
    File::open(folder)?.sync_all()
}

fn edited_ms(file: &fs::DirEntry) -> Option<u64> {
    let edited = file.metadata().ok()?.modified().ok()?;
    u64::try_from(edited.duration_since(UNIX_EPOCH).ok()?.as_millis()).ok()
}

/// A text that isn't there was removed. In a write that error means the folder is gone.
fn missing(error: &io::Error) -> SaveError {
    if error.kind() == io::ErrorKind::NotFound {
        SaveError::Removed
    } else {
        SaveError::from_io(error)
    }
}

/// How a text begins, for its title. `None` if it can't be read: the row then has no title,
/// and the text is still listed.
fn head(path: &Path) -> Option<String> {
    let mut bytes = Vec::new();
    File::open(path)
        .ok()?
        .take(HEAD_BYTES as u64)
        .read_to_end(&mut bytes)
        .ok()?;
    Some(beginning(&bytes))
}

/// As much of a text as its title is looked for in, so that it's called the same everywhere.
fn beginning(bytes: &[u8]) -> String {
    let mut text = decode(&bytes[..bytes.len().min(HEAD_BYTES)]).text;
    // The cut can fall inside a letter.
    text.truncate(text.trim_end_matches('\u{fffd}').len());
    text
}

/// What the words on a page are listed under once they're saved.
pub fn title_of(text: &str) -> Option<String> {
    title(&beginning(text.as_bytes()))
}

/// What the writer would call a text: its first line with words in it, without the Markdown
/// marks. It's a label only. The text itself is never changed by it.
fn title(text: &str) -> Option<String> {
    text_lines(text)
        .map(without_marks)
        .find(|line| line.chars().any(char::is_alphanumeric))
        .map(|line| shortened(&line))
}

/// The lines after any frontmatter. One that is never closed runs to the end, as in the
/// editor (src/editor/dialect.ts), so it has no title to give.
fn text_lines(text: &str) -> impl Iterator<Item = &str> {
    let mut lines = text.lines().peekable();
    if lines.peek().is_some_and(|line| line.trim_end() == "---") {
        lines.next();
        for line in lines.by_ref() {
            if matches!(line.trim_end(), "---" | "...") {
                break;
            }
        }
    }
    lines
}

/// A line as it reads, without its Markdown.
pub fn without_marks(line: &str) -> String {
    let mut rest = line.trim();
    while let Some(after) = after_block_mark(rest) {
        rest = after.trim_start();
    }
    let chars: Vec<char> = without_addresses(rest).chars().collect();
    let beside = |at: usize, is: fn(char) -> bool| {
        let before = at.checked_sub(1).and_then(|at| chars.get(at));
        let after = chars.get(at + 1);
        before.is_some_and(|c| is(*c)) && after.is_some_and(|c| is(*c))
    };
    chars
        .iter()
        .enumerate()
        .filter(|&(at, c)| {
            // `snake_case` and `2 * 3` keep theirs.
            !matches!(c, '*' | '_' | '`')
                || beside(at, char::is_alphanumeric)
                || beside(at, char::is_whitespace)
        })
        .map(|(_, c)| c)
        .collect::<String>()
        .trim()
        .to_owned()
}

/// A line in which a link or a picture is only its words, as it's drawn.
fn without_addresses(line: &str) -> String {
    let mut read = String::with_capacity(line.len());
    // Where the brackets that aren't closed yet are in it.
    let mut open = Vec::new();
    let mut rest = line;
    while let Some(c) = rest.chars().next() {
        rest = &rest[c.len_utf8()..];
        match (c, after_address(rest)) {
            ('[', _) => open.push(read.len()),
            (']', after) => {
                if let (Some(words), Some(after)) = (open.pop(), after) {
                    read.remove(words);
                    if read[..words].ends_with('!') {
                        read.remove(words - 1);
                    }
                    rest = after;
                    continue;
                }
            }
            _ => {}
        }
        read.push(c);
    }
    read
}

/// What comes after the address of a link, `(address "title")`, if that's what a line begins with.
/// In `[sic](in the letter)` it isn't.
fn after_address(line: &str) -> Option<&str> {
    let mut depth = 0;
    let end = line.char_indices().find_map(|(at, c)| {
        match c {
            '(' => depth += 1,
            ')' => depth -= 1,
            _ => {}
        }
        // As deep as anybody nests them, or a line of nothing else would take long to read.
        (!(1..=32).contains(&depth)).then_some(at)
    })?;
    let inside = line.get(1..end)?.trim();
    let title = match inside.split_once(char::is_whitespace) {
        Some((address, title)) if !address.starts_with('<') => title.trim_start(),
        _ => "",
    };
    let is_link = depth == 0 && (title.is_empty() || title.starts_with(['"', '\'', '(']));
    is_link.then(|| &line[end + 1..])
}

/// What follows a heading, quote, list or task mark that opens the line.
fn after_block_mark(line: &str) -> Option<&str> {
    if let Some(quoted) = line.strip_prefix('>') {
        return Some(quoted);
    }
    if let Some(task) = ["[ ] ", "[x] ", "[X] "]
        .iter()
        .find_map(|mark| line.strip_prefix(mark))
    {
        return Some(task);
    }
    let (mark, rest) = line.split_once(char::is_whitespace)?;
    let heading = mark.len() <= 6 && mark.bytes().all(|b| b == b'#');
    let numbered = mark
        .strip_suffix(['.', ')'])
        .is_some_and(|number| !number.is_empty() && number.bytes().all(|b| b.is_ascii_digit()));
    (heading || numbered || matches!(mark, "-" | "*" | "+")).then_some(rest)
}

/// Cut between words where it can be, so that no letter loses its marks.
pub fn shortened(line: &str) -> String {
    let Some((end, _)) = line.char_indices().nth(TITLE_CHARS) else {
        return line.to_owned();
    };
    let head = &line[..end];
    head.rfind(char::is_whitespace)
        .map_or(head, |space| &head[..space])
        .trim_end()
        .to_owned()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt as _;

    const VOCALISED: &str = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\nḥadīth, ʿilm, e\u{301} and é\n";
    const NOW: u64 = 1_798_000_000_000;

    fn scratch(test: &str) -> (PathBuf, Writing) {
        let root = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("target/writing-tests")
            .join(test);
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).unwrap();
        let writing = Writing::new(&root);
        (root, writing)
    }

    fn on_disk(writing: &Writing, id: &str) -> Vec<u8> {
        fs::read(writing.text(id).unwrap()).unwrap()
    }

    fn entries(folder: &Path) -> Vec<String> {
        let mut names: Vec<_> = files(folder).unwrap().into_iter().map(|f| f.0).collect();
        names.sort();
        names
    }

    fn origin(name: &str) -> Origin {
        Origin {
            name: Some(name.to_owned()),
            digest: "ab".repeat(32),
        }
    }

    #[test]
    fn keeps_exactly_what_was_typed() {
        let (_, mut writing) = scratch("exact");
        let id = writing.create("", None, NOW).unwrap();
        writing.save(&id, VOCALISED).unwrap();
        assert_eq!(on_disk(&writing, &id), VOCALISED.as_bytes());
        let opened = writing.open(&id).unwrap();
        assert_eq!(opened.text, VOCALISED);
        assert_eq!(opened.copy_of, None);
    }

    #[test]
    fn a_copy_keeps_its_line_endings_and_bom_and_leaves_the_received_text_alone() {
        let (root, mut writing) = scratch("copy");
        let received = root.join("received");
        fs::create_dir(&received).unwrap();
        let bytes = "\u{feff}# نص\r\nبِسْمِ\r\n".as_bytes();
        fs::write(received.join("exact"), bytes).unwrap();
        let id = writing.copy(bytes, &origin("a/نص.md"), NOW).unwrap();
        assert_eq!(on_disk(&writing, &id), bytes);

        let opened = writing.open(&id).unwrap();
        assert_eq!(opened.text, "# نص\nبِسْمِ\n");
        assert_eq!(opened.copy_of, Some(origin("a/نص.md")));
        writing.save(&id, "# نص\nبِسْمِ ٱللَّهِ\n").unwrap();
        assert_eq!(
            on_disk(&writing, &id),
            "\u{feff}# نص\r\nبِسْمِ ٱللَّهِ\r\n".as_bytes()
        );
        assert_eq!(fs::read(received.join("exact")).unwrap(), bytes);
        assert_eq!(
            writing.list(NOW).unwrap().texts[0].copy_of,
            Some(origin("a/نص.md"))
        );
    }

    /// Everything selected and deleted, the pause in which that's saved, and an undo.
    #[test]
    fn an_undo_after_emptying_a_copy_brings_back_its_line_endings_and_bom() {
        let (_, mut writing) = scratch("undo");
        let bytes = "\u{feff}# نص\r\nبِسْمِ\r\n".as_bytes();
        let id = writing.copy(bytes, &origin("a.md"), NOW).unwrap();
        let text = writing.open(&id).unwrap().text;
        writing.save(&id, "").unwrap();
        assert_eq!(on_disk(&writing, &id), b"");
        writing.save(&id, &text).unwrap();
        assert_eq!(on_disk(&writing, &id), bytes);
    }

    /// What a pasted text or a keyboard brings is part of the words. It mustn't be taken for
    /// the file's own at the next save, and written twice.
    #[test]
    fn a_bom_or_line_break_that_was_typed_is_written_once() {
        let (_, mut writing) = scratch("typed");
        let id = writing.create("\u{feff}one\r\ntwo", None, NOW).unwrap();
        writing.save(&id, "\u{feff}one\r\ntwo\nthree").unwrap();
        assert_eq!(
            on_disk(&writing, &id),
            "\u{feff}one\r\ntwo\nthree".as_bytes()
        );
        let id = writing.create("\u{feff}one", None, NOW).unwrap();
        assert_eq!(writing.open(&id).unwrap().text, "one");
        writing.save(&id, "one\ntwo").unwrap();
        assert_eq!(on_disk(&writing, &id), "\u{feff}one\ntwo".as_bytes());
    }

    #[test]
    fn bytes_that_are_not_text_are_never_made_editable() {
        let (root, mut writing) = scratch("not-text");
        assert_eq!(
            writing.copy(b"caf\xe9\n", &origin("latin1.md"), NOW),
            Err(SaveError::NotUtf8)
        );
        assert_eq!(entries(&root), [] as [&str; 0]);
        // One of ours that was damaged on the disk isn't written over either.
        let id = writing.create("words", None, NOW).unwrap();
        fs::write(writing.text(&id).unwrap(), b"w\xffrds").unwrap();
        assert_eq!(writing.open(&id).unwrap_err(), SaveError::NotUtf8);
        assert_eq!(writing.save(&id, "new"), Err(SaveError::NotUtf8));
        assert_eq!(on_disk(&writing, &id), b"w\xffrds");
    }

    #[test]
    fn two_texts_begun_in_one_moment_are_two_texts() {
        let (_, mut writing) = scratch("moment");
        let first = writing.create("first", None, NOW).unwrap();
        let second = writing.create("second", None, NOW).unwrap();
        assert_ne!(first, second);
        assert_eq!(on_disk(&writing, &first), b"first");
        assert_eq!(on_disk(&writing, &second), b"second");
        // A clock gone back to an earlier text's moment must not touch that text.
        let third = writing.create("third", None, NOW).unwrap();
        assert_eq!(on_disk(&writing, &first), b"first");
        assert_eq!(on_disk(&writing, &third), b"third");
    }

    #[test]
    fn only_an_id_reaches_the_disk() {
        let (root, mut writing) = scratch("ids");
        fs::write(root.join("settings.json"), b"{}").unwrap();
        let upper = "ABCDEFABCDEF";
        for bad in [
            "",
            "..",
            "../settings",
            "a/b",
            "0",
            upper,
            "00000000000g",
            "0000000000000",
        ] {
            assert_eq!(writing.open(bad).unwrap_err(), SaveError::Outside, "{bad}");
            assert_eq!(writing.save(bad, "x"), Err(SaveError::Outside), "{bad}");
            assert_eq!(writing.remove(bad, NOW), Err(SaveError::Outside), "{bad}");
            assert_eq!(writing.restore(bad, NOW), Err(SaveError::Outside), "{bad}");
        }
        assert_eq!(entries(&root), ["settings.json"]);
        assert_eq!(fs::read(root.join("settings.json")).unwrap(), b"{}");
    }

    #[test]
    fn a_failed_save_says_why_and_keeps_the_text_that_was_there() {
        let (_, mut writing) = scratch("read-only");
        let id = writing.create("before", None, NOW).unwrap();
        fs::set_permissions(&writing.texts, fs::Permissions::from_mode(0o555)).unwrap();
        let saved = writing.save(&id, "after");
        let begun = writing.create("new", None, NOW + 1);
        let copied = writing.copy(b"copy", &origin("a.md"), NOW + 1);
        let removed = writing.remove(&id, NOW);
        fs::set_permissions(&writing.texts, fs::Permissions::from_mode(0o755)).unwrap();
        assert_eq!(saved, Err(SaveError::PermissionDenied));
        assert_eq!(begun, Err(SaveError::PermissionDenied));
        assert_eq!(copied, Err(SaveError::PermissionDenied));
        assert_eq!(removed, Err(SaveError::PermissionDenied));
        assert_eq!(entries(&writing.texts), [format!("{id}.md")]);
        assert_eq!(on_disk(&writing, &id), b"before");
        // And the words get there once the way is clear.
        writing.save(&id, "after").unwrap();
        assert_eq!(on_disk(&writing, &id), b"after");
    }

    /// A folder that can't be read can't be synced either, and a rename in it still works.
    #[test]
    fn a_write_is_not_called_saved_until_its_folder_is_on_the_disk() {
        let (_, mut writing) = scratch("folder");
        let id = writing.create("before", None, NOW).unwrap();
        fs::set_permissions(&writing.texts, fs::Permissions::from_mode(0o333)).unwrap();
        let saved = writing.save(&id, "after");
        let again = writing.save(&id, "after");
        let copied = writing.copy(b"copy", &origin("a.md"), NOW + 1);
        fs::set_permissions(&writing.texts, fs::Permissions::from_mode(0o755)).unwrap();
        assert_eq!(saved, Err(SaveError::PermissionDenied));
        assert_eq!(again, Err(SaveError::PermissionDenied));
        assert_eq!(copied, Err(SaveError::PermissionDenied));
        assert_eq!(entries(&writing.texts), [format!("{id}.md")]);
        writing.save(&id, "after").unwrap();
        assert_eq!(on_disk(&writing, &id), b"after");
    }

    /// Saying that nothing was changed would leave the page on a text that is gone.
    #[test]
    fn a_text_whose_folder_failed_after_it_was_moved_is_moved() {
        let (_, mut writing) = scratch("moved");
        let id = writing.create("words", None, NOW).unwrap();
        fs::set_permissions(&writing.texts, fs::Permissions::from_mode(0o333)).unwrap();
        let removed = writing.remove(&id, NOW);
        let back = writing.restore(&id, NOW);
        fs::set_permissions(&writing.texts, fs::Permissions::from_mode(0o755)).unwrap();
        assert_eq!(removed, Ok(()));
        assert_eq!(back, Ok(id.clone()));
        assert_eq!(on_disk(&writing, &id), b"words");
    }

    /// A rename that can't happen, as when something else holds the name: a folder here.
    #[test]
    fn a_copy_that_fails_halfway_leaves_nothing() {
        let (_, writing) = scratch("halfway");
        fs::create_dir_all(writing.texts.join(format!(".{}.md.part", stamp(NOW)))).unwrap();
        assert!(writing.copy(b"copy", &origin("a.md"), NOW).is_err());
        assert_eq!(writing.list(NOW).unwrap().texts, []);
        assert!(!writing.note(&stamp(NOW)).exists());
    }

    #[test]
    fn a_killed_save_leaves_the_old_text_and_is_cleared() {
        let (_, mut writing) = scratch("killed");
        let id = writing.create("whole", None, NOW).unwrap();
        let half = writing.texts.join(format!(".{id}.md.part"));
        fs::write(&half, b"hal").unwrap();
        let listing = writing.list(NOW).unwrap();
        assert_eq!(listing.texts.len(), 1);
        assert_eq!(on_disk(&writing, &id), b"whole");
        assert!(!half.exists());
    }

    #[test]
    fn a_text_gone_from_the_disk_is_written_again_from_the_page() {
        let (_, mut writing) = scratch("gone");
        let id = writing.create("words", None, NOW).unwrap();
        fs::remove_file(writing.text(&id).unwrap()).unwrap();
        assert_eq!(writing.open(&id).unwrap_err(), SaveError::Removed);
        writing.save(&id, "words and more").unwrap();
        assert_eq!(on_disk(&writing, &id), b"words and more");
    }

    #[test]
    fn saving_the_same_words_is_not_an_edit() {
        let (_, mut writing) = scratch("same");
        let id = writing.create("words", None, NOW).unwrap();
        let path = writing.text(&id).unwrap();
        let earlier = UNIX_EPOCH + std::time::Duration::from_secs(1_000);
        File::options()
            .write(true)
            .open(&path)
            .unwrap()
            .set_modified(earlier)
            .unwrap();
        writing.save(&id, "words").unwrap();
        assert_eq!(
            writing.list(NOW).unwrap().texts[0].edited_ms,
            Some(1_000_000)
        );
        writing.save(&id, "other words").unwrap();
        assert!(writing.list(NOW).unwrap().texts[0].edited_ms > Some(1_000_000));
    }

    #[test]
    fn a_removed_text_can_be_put_back_with_its_origin() {
        let (_, mut writing) = scratch("removed");
        let id = writing
            .copy(VOCALISED.as_bytes(), &origin("a.md"), NOW)
            .unwrap();
        writing.remove(&id, NOW + 5).unwrap();
        let listing = writing.list(NOW + 5).unwrap();
        assert_eq!(listing.texts, []);
        assert_eq!(listing.removed.len(), 1);
        assert_eq!(listing.removed[0].removed_ms, NOW + 5);
        assert_eq!(writing.open(&id).unwrap_err(), SaveError::Removed);
        assert_eq!(writing.restore(&id, NOW + 5).unwrap(), id);
        let listing = writing.list(NOW + 5).unwrap();
        assert_eq!(listing.removed, []);
        assert_eq!(listing.texts[0].copy_of, Some(origin("a.md")));
        assert_eq!(on_disk(&writing, &id), VOCALISED.as_bytes());
        assert_eq!(writing.restore(&id, NOW + 5), Err(SaveError::Removed));
    }

    #[test]
    fn an_emptied_text_leaves_nothing_behind() {
        let (_, mut writing) = scratch("emptied");
        let id = writing
            .copy("\u{feff}words".as_bytes(), &origin("a.md"), NOW)
            .unwrap();
        writing.open(&id).unwrap();
        writing.save(&id, "").unwrap();
        writing.remove(&id, NOW).unwrap();
        assert_eq!(writing.list(NOW).unwrap(), Listing::default());
        assert_eq!(entries(&writing.texts), [] as [&str; 0]);
        assert_eq!(writing.remove(&id, NOW), Err(SaveError::Removed));
    }

    #[test]
    fn a_copy_that_mixes_line_endings_is_saved_with_one_kind() {
        let (_, mut writing) = scratch("mixed");
        let id = writing
            .copy(b"a\r\nb\nc\r\n", &origin("a.md"), NOW)
            .unwrap();
        assert_eq!(writing.open(&id).unwrap().text, "a\nb\nc\n");
        assert_eq!(on_disk(&writing, &id), b"a\r\nb\nc\r\n");
        writing.save(&id, "a\nb\nc\nd\n").unwrap();
        assert_eq!(on_disk(&writing, &id), b"a\r\nb\r\nc\r\nd\r\n");
    }

    #[test]
    fn a_text_is_kept_in_a_folder_until_it_is_taken_out() {
        let (_, mut writing) = scratch("folder-of");
        let id = writing.create("words", Some("Letters"), NOW).unwrap();
        let folder = |writing: &Writing| writing.list(NOW).unwrap().texts[0].folder.clone();
        assert_eq!(
            writing.open(&id).unwrap().folder.as_deref(),
            Some("Letters")
        );
        assert_eq!(folder(&writing).as_deref(), Some("Letters"));

        let moved = writing.file(&id, Some("رسائل")).unwrap();
        assert_eq!(moved.as_deref(), Some("رسائل"));
        assert_eq!(folder(&writing), moved);
        // It keeps its folder while it's edited, and while it's removed.
        writing.save(&id, "other words").unwrap();
        writing.remove(&id, NOW).unwrap();
        writing.restore(&id, NOW).unwrap();
        assert_eq!(folder(&writing), moved);

        assert_eq!(writing.file(&id, None), Ok(None));
        assert_eq!(folder(&writing), None);
        assert_eq!(entries(&writing.texts), [format!("{id}.md")]);
        assert_eq!(writing.file("0000000000ff", None), Err(SaveError::Removed));
        assert_eq!(writing.file("../key", None), Err(SaveError::Outside));
    }

    #[test]
    fn a_folder_is_there_before_and_after_its_texts() {
        let (root, mut writing) = scratch("folder-empty");
        let folders = |writing: &Writing| writing.list(NOW).unwrap().folders;
        assert_eq!(
            writing.add_folder(" Letters \n home ").unwrap().as_deref(),
            Some("Letters home")
        );
        assert_eq!(
            writing.add_folder("letters home").unwrap().as_deref(),
            Some("Letters home")
        );
        assert_eq!(writing.add_folder(" / ").unwrap(), None);
        assert_eq!(folders(&writing), ["Letters home"]);
        let id = writing.create("words", Some("Letters home"), NOW).unwrap();
        writing.remove(&id, NOW).unwrap();
        assert_eq!(folders(&Writing::new(&root)), ["Letters home"]);

        // The app before this one wrote only notes, and its folders stay too, once they're listed.
        let id = writing.create("words", None, NOW + 1).unwrap();
        fs::write(writing.note(&id), br#"{"folder":"Poems"}"#).unwrap();
        assert_eq!(folders(&writing), ["Letters home", "Poems"]);
        writing.file(&id, None).unwrap();
        assert_eq!(folders(&writing), ["Letters home", "Poems"]);
        // But not one that had already gone with its last text.
        let id = writing.create("words", None, NOW + 2).unwrap();
        fs::write(writing.note(&id), br#"{"folder":"Gone"}"#).unwrap();
        writing.remove(&id, NOW + 2).unwrap();
        assert_eq!(folders(&writing), ["Letters home", "Poems"]);
    }

    #[test]
    fn a_renamed_folder_has_all_its_texts_and_the_removed_ones_when_they_come_back() {
        let (_, mut writing) = scratch("folder-renamed");
        let ids = [NOW, NOW + 1].map(|now| writing.create("words", Some("Letters"), now).unwrap());
        let other = writing.create("words", Some("Poems"), NOW + 2).unwrap();
        writing.remove(&ids[1], NOW).unwrap();
        let before = on_disk(&writing, &ids[0]);
        assert_eq!(
            writing.rename_folder("Letters", " Letters home").as_deref(),
            Ok("Letters home")
        );
        writing.restore(&ids[1], NOW).unwrap();
        for id in &ids {
            assert_eq!(
                writing.open(id).unwrap().folder.as_deref(),
                Some("Letters home")
            );
        }
        assert_eq!(
            writing.open(&other).unwrap().folder.as_deref(),
            Some("Poems")
        );
        assert_eq!(on_disk(&writing, &ids[0]), before);
        assert_eq!(
            writing.list(NOW).unwrap().folders,
            ["Letters home", "Poems"]
        );

        // Another folder's name isn't free, and one that can't be seen is no name.
        assert_eq!(
            writing.rename_folder("Poems", "letters HOME"),
            Err(SaveError::Exists)
        );
        assert_eq!(
            writing.rename_folder("Poems", " \n").as_deref(),
            Ok("Poems")
        );
        // A new one with the old name begins empty.
        writing.add_folder("Letters").unwrap();
        assert_eq!(
            writing.file(&other, Some("Letters")).unwrap().as_deref(),
            Some("Letters")
        );
        let of = |folder: &str| {
            let texts = writing.list(NOW).unwrap().texts;
            texts
                .iter()
                .filter(|text| text.folder.as_deref() == Some(folder))
                .count()
        };
        assert_eq!((of("Letters"), of("Letters home"), of("Poems")), (1, 2, 0));
    }

    #[test]
    fn a_deleted_folder_never_takes_a_text_with_it_and_can_come_back() {
        let (_, mut writing) = scratch("folder-deleted");
        let id = writing.create("words", Some("Letters"), NOW).unwrap();
        writing.delete_folder("Letters").unwrap();
        let listing = writing.list(NOW).unwrap();
        assert_eq!(listing.folders, [] as [&str; 0]);
        assert_eq!(listing.texts[0].folder, None);
        assert_eq!(writing.open(&id).unwrap().folder, None);
        assert_eq!(on_disk(&writing, &id), b"words");

        writing.restore_folder("Letters").unwrap();
        assert_eq!(
            writing.list(NOW).unwrap().texts[0].folder.as_deref(),
            Some("Letters")
        );
        // Also one that was empty, and was forgotten with the next look at the list.
        writing.add_folder("Drafts").unwrap();
        writing.delete_folder("Drafts").unwrap();
        writing.list(NOW).unwrap();
        writing.restore_folder("Drafts").unwrap();
        assert_eq!(writing.list(NOW).unwrap().folders, ["Letters", "Drafts"]);
    }

    /// One write decides, so it's either done for every text or for none.
    #[test]
    fn a_folder_that_cannot_be_changed_says_why_and_stays_as_it_was() {
        let (root, mut writing) = scratch("folder-refused");
        let id = writing.create("words", Some("Letters"), NOW).unwrap();
        fs::set_permissions(&root, fs::Permissions::from_mode(0o555)).unwrap();
        let refused = Err(SaveError::PermissionDenied);
        assert_eq!(
            writing.rename_folder("Letters", "Poems"),
            refused.clone().map(|()| String::new())
        );
        assert_eq!(writing.delete_folder("Letters"), refused);
        assert_eq!(
            writing.add_folder("Drafts"),
            Err(SaveError::PermissionDenied)
        );
        assert_eq!(
            writing.file(&id, Some("Drafts")),
            Err(SaveError::PermissionDenied)
        );
        fs::set_permissions(&root, fs::Permissions::from_mode(0o755)).unwrap();
        assert_eq!(writing.list(NOW).unwrap().folders, ["Letters"]);
        assert_eq!(
            writing.open(&id).unwrap().folder.as_deref(),
            Some("Letters")
        );
    }

    #[test]
    fn a_copy_stays_in_the_folder_it_has_on_the_stick_and_keeps_its_origin_when_moved() {
        let (_, mut writing) = scratch("folder-copy");
        for (path, folder) in [
            ("Letters/1902/one.md", Some("Letters")),
            ("one.md", None),
            ("/one.md", None),
            ("odd/", None),
        ] {
            let id = writing.copy(b"words", &origin(path), NOW).unwrap();
            assert_eq!(
                writing.open(&id).unwrap().folder.as_deref(),
                folder,
                "{path}"
            );
            writing.remove(&id, NOW).unwrap();
        }
        let id = writing
            .copy(b"words", &origin("Letters/one.md"), NOW)
            .unwrap();
        writing.file(&id, Some("Drafts")).unwrap();
        let opened = writing.open(&id).unwrap();
        assert_eq!(opened.folder.as_deref(), Some("Drafts"));
        assert_eq!(opened.copy_of, Some(origin("Letters/one.md")));
        // Out of every folder, it's still a copy.
        writing.file(&id, None).unwrap();
        assert_eq!(
            writing.open(&id).unwrap().copy_of,
            Some(origin("Letters/one.md"))
        );
    }

    #[test]
    fn a_received_text_has_one_copy_and_another_once_that_is_removed() {
        let (_, writing) = scratch("one-copy");
        let received = origin("a.md");
        let id = writing.copy(b"words", &received, NOW).unwrap();
        writing.save(&id, "my words").unwrap();
        // Under another name it's the same text.
        for name in ["a.md", "b.md"] {
            assert_eq!(writing.copy(b"words", &origin(name), NOW + 1).unwrap(), id);
        }
        assert_eq!(on_disk(&writing, &id), b"my words");
        let other = Origin {
            digest: "ef".repeat(32),
            ..received.clone()
        };
        assert_ne!(writing.copy(b"words", &other, NOW + 1).unwrap(), id);

        writing.remove(&id, NOW).unwrap();
        let anew = writing.copy(b"words", &received, NOW + 2).unwrap();
        assert_ne!(anew, id);
        assert_eq!(on_disk(&writing, &anew), b"words");
    }

    #[test]
    fn moving_a_text_is_not_an_edit() {
        let (_, mut writing) = scratch("folder-edited");
        let id = writing.create("words", None, NOW).unwrap();
        File::options()
            .write(true)
            .open(writing.text(&id).unwrap())
            .unwrap()
            .set_modified(UNIX_EPOCH + std::time::Duration::from_secs(1_000))
            .unwrap();
        writing.file(&id, Some("Letters")).unwrap();
        assert_eq!(
            writing.list(NOW).unwrap().texts[0].edited_ms,
            Some(1_000_000)
        );
        assert_eq!(on_disk(&writing, &id), b"words");
    }

    #[test]
    fn a_folders_name_is_a_few_words_on_one_line() {
        for (typed, kept) in [
            ("Letters", Some("Letters")),
            ("  Letters \n home ", Some("Letters home")),
            ("رَسَائِل", Some("رَسَائِل")),
            ("a/b", Some("a b")),
            ("📖", Some("📖")),
            ("—", Some("—")),
            ("", None),
            (" \t", None),
            ("//", None),
            ("\u{200b}\u{200f}", None),
        ] {
            assert_eq!(folder_name(typed).as_deref(), kept, "{typed:?}");
        }
        assert!(folder_name(&"long ".repeat(100)).unwrap().len() <= TITLE_CHARS);
    }

    /// The app before folders wrote only an origin, and one from after it may write more.
    #[test]
    fn a_note_from_another_version_is_read_for_what_it_has() {
        let (_, mut writing) = scratch("note-versions");
        let id = writing.create("words", None, NOW).unwrap();
        let digest = "ab".repeat(32);
        for (json, copied, folder) in [
            (
                format!(r#"{{"name":"a.md","digest":"{digest}"}}"#),
                true,
                None,
            ),
            (
                format!(r#"{{"name":null,"digest":"{digest}"}}"#),
                true,
                None,
            ),
            (
                r#"{"folder":"Letters","later":1}"#.to_owned(),
                false,
                Some("Letters"),
            ),
            (format!(r#"{{"digest":"{digest}","folder":7}}"#), true, None),
        ] {
            fs::write(writing.note(&id), &json).unwrap();
            let opened = writing.open(&id).unwrap();
            assert_eq!(opened.copy_of.is_some(), copied, "{json}");
            assert_eq!(opened.folder.as_deref(), folder, "{json}");
        }
    }

    #[test]
    fn putting_a_text_back_never_replaces_another() {
        let (_, mut writing) = scratch("put-back");
        let id = writing.create("first", None, NOW).unwrap();
        writing.remove(&id, NOW).unwrap();
        assert_eq!(writing.create("second", None, NOW).unwrap(), id);
        writing.remove(&id, NOW).unwrap();
        assert_eq!(writing.create("third", None, NOW).unwrap(), id);
        assert_eq!(writing.list(NOW).unwrap().removed.len(), 2);
        let back = writing.restore(&id, NOW).unwrap();
        assert_ne!(back, id);
        assert_eq!(on_disk(&writing, &back), b"first");
        assert_eq!(on_disk(&writing, &id), b"third");
    }

    #[test]
    fn a_removed_text_goes_after_a_month_and_not_before() {
        let (_, writing) = scratch("month");
        let id = writing.copy(b"words", &origin("a.md"), NOW).unwrap();
        writing.remove(&id, NOW).unwrap();
        assert_eq!(writing.list(NOW + KEPT_MS).unwrap().removed.len(), 1);
        // A clock that has gone back keeps it, too.
        assert_eq!(writing.list(0).unwrap().removed.len(), 1);
        assert_eq!(writing.list(NOW + KEPT_MS + 1).unwrap().removed, []);
        assert_eq!(entries(&writing.removed), [] as [&str; 0]);
        assert_eq!(entries(&writing.texts), [] as [&str; 0]);
    }

    #[test]
    fn a_lost_or_damaged_note_costs_the_origin_and_never_the_text() {
        let (_, mut writing) = scratch("note");
        let id = writing.copy(b"words", &origin("a.md"), NOW).unwrap();
        fs::write(writing.note(&id), b"{").unwrap();
        assert_eq!(writing.open(&id).unwrap().text, "words");
        assert_eq!(writing.list(NOW).unwrap().texts[0].copy_of, None);
        assert_eq!(
            writing.file(&id, Some("Letters")).unwrap().as_deref(),
            Some("Letters")
        );
    }

    #[test]
    fn lists_the_last_edited_first_and_nothing_it_did_not_write() {
        let (_, mut writing) = scratch("list");
        assert_eq!(writing.list(NOW).unwrap(), Listing::default());
        let first = writing.create("# First\n", None, NOW).unwrap();
        let second = writing.create("Second", None, NOW + 1).unwrap();
        for (id, seconds) in [(&first, 20), (&second, 10)] {
            File::options()
                .write(true)
                .open(writing.text(id).unwrap())
                .unwrap()
                .set_modified(UNIX_EPOCH + std::time::Duration::from_secs(seconds))
                .unwrap();
        }
        fs::write(writing.texts.join("notes.md"), b"x").unwrap();
        fs::write(writing.texts.join(".DS_Store"), b"x").unwrap();
        let texts = writing.list(NOW).unwrap().texts;
        let titles: Vec<_> = texts.iter().map(|t| t.title.as_deref()).collect();
        assert_eq!(titles, [Some("First"), Some("Second")]);
    }

    #[test]
    fn the_title_is_the_first_line_with_words() {
        for (text, expected) in [
            ("", None),
            ("\n\n---\n***\n", None),
            ("# How will we think\n\nWho", Some("How will we think")),
            ("###### رِسَالَة\n", Some("رِسَالَة")),
            ("\n\n  Dear Ibrāhīm,\n", Some("Dear Ibrāhīm,")),
            (
                "> - [ ] **Bread**, *milk* and `salt`",
                Some("Bread, milk and salt"),
            ),
            ("1. First of all\n", Some("First of all")),
            ("12) twelfth", Some("twelfth")),
            ("#tag and -5 degrees", Some("#tag and -5 degrees")),
            ("snake_case and 2 * 3", Some("snake_case and 2 * 3")),
            ("_Whispered_, then _loud_.", Some("Whispered, then loud.")),
            (
                "# A [letter](https://example.org/a_(b)) to **[her](b.md \"To her\")**",
                Some("A letter to her"),
            ),
            (
                "![A *lamp*](lamp.jpg) and [![it](a.png)](<b c.md>)",
                Some("A lamp and it"),
            ),
            (
                "He [sic](in 1820) wrote [so] (1) [a](",
                Some("He [sic](in 1820) wrote [so] (1) [a]("),
            ),
            ("[](https://example.org)\nhere", Some("here")),
            ("---\ntitle: X\n---\n\n# Y\n", Some("Y")),
            ("---\ntitle: never closed\n", None),
            ("1984", Some("1984")),
            ("line one\r\nline two", Some("line one")),
        ] {
            assert_eq!(
                title(&decode(text.as_bytes()).text).as_deref(),
                expected,
                "{text:?}"
            );
        }
    }

    #[test]
    fn another_app_gets_the_very_bytes_under_the_title_that_is_listed() {
        let (_, writing) = scratch("read");
        let bytes = "\u{feff}# رِسَالَة\r\n\r\ne\u{301}\r\n".as_bytes();
        let id = writing.copy(bytes, &origin("a.md"), NOW).unwrap();
        let (title, read) = writing.read(&id).unwrap();
        assert_eq!(read, bytes);
        assert_eq!(title, writing.list(NOW).unwrap().texts[0].title);
        assert_eq!(title.as_deref(), Some("رِسَالَة"));
        writing.remove(&id, NOW).unwrap();
        assert_eq!(writing.read(&id), Err(SaveError::Removed));
        assert_eq!(writing.read("../key"), Err(SaveError::Outside));
    }

    #[test]
    fn a_long_first_line_is_cut_between_words() {
        let sentence = "ٱلرَّحْمَٰنِ ".repeat(40);
        let cut = title(&sentence).unwrap();
        assert!(cut.chars().count() <= TITLE_CHARS);
        assert!(cut.split(' ').all(|word| word == "ٱلرَّحْمَٰنِ"), "{cut}");
        assert_eq!(title(&"a".repeat(500)).unwrap(), "a".repeat(TITLE_CHARS));
    }

    #[test]
    fn a_title_is_read_from_the_beginning_of_a_long_text_only() {
        let (_, mut writing) = scratch("head");
        // Two bytes a letter, from an odd place, so that the cut falls inside one.
        let text = format!("x{}", "ص".repeat(5_000));
        let id = writing.create(&text, None, NOW).unwrap();
        let listed = writing.list(NOW).unwrap().texts[0].title.clone();
        assert!(!listed.as_deref().unwrap().contains('\u{fffd}'));
        let opened = writing.open(&id).unwrap();
        assert_eq!(opened.text, text);
        // The page calls it the same as the list does, before a save and after.
        assert_eq!(opened.title, listed);
        assert_eq!(title_of(&text), listed);
    }
}
