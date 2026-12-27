//! A text on its way to another app (ADR-0028). The phone's own list of apps wants a file with a
//! name that people can read, so a copy goes into `shared/<moment>/` in the app's cache, and the
//! app that's picked may read that one file and nothing else of ours. On an iPhone an app that
//! sends messages gets the words in place of the file (ADR-0033).
//!
//! Here, and nowhere else, words from a text or a print become the name of a file. `file_name`
//! leaves nothing in them that could lead out of the copy's own folder.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use bismillah_text::SaveError;
use tauri::AppHandle;

use crate::writing::{is_stamp, stamp};

/// Another app may read its copy well after it was picked, as when a letter waits to be sent.
const KEPT_MS: u64 = 24 * 60 * 60 * 1000;
/// File systems take 255. The rest is for what other apps add, as in "Bread (2).md".
const NAME_BYTES: usize = 200;

/// Makes the copy that another app will read, and says where it is.
pub fn copy(cache: &Path, name: &str, bytes: &[u8], now_ms: u64) -> io::Result<PathBuf> {
    let shared = cache.join("shared");
    fs::create_dir_all(&shared)?;
    let mut at = now_ms;
    let folder = loop {
        let folder = shared.join(stamp(at));
        match fs::create_dir(&folder) {
            Ok(()) => break folder,
            Err(error) if error.kind() == io::ErrorKind::AlreadyExists => at = at.wrapping_add(1),
            Err(error) => return Err(error),
        }
    };
    let copy = folder.join(file_name(name));
    fs::write(&copy, bytes).inspect_err(|_| {
        // Half a text must not be there to be read.
        let _ = fs::remove_dir_all(&folder);
    })?;
    Ok(copy)
}

/// Deletes the copies made more than a day ago, or a day ahead by a clock that was wrong.
pub fn sweep(cache: &Path, now_ms: u64) {
    let Ok(folders) = fs::read_dir(cache.join("shared")) else {
        return;
    };
    for folder in folders.flatten() {
        let name = folder.file_name();
        let made_ms = name
            .to_str()
            .filter(|name| is_stamp(name))
            .and_then(|name| u64::from_str_radix(name, 16).ok());
        if made_ms.is_some_and(|made| made.abs_diff(now_ms) > KEPT_MS) {
            let _ = fs::remove_dir_all(folder.path());
        }
    }
}

/// A name that phones and computers can store, and that is only ever a name: a character with a
/// meaning in a path becomes a space, and no name begins or ends with a dot. Nor does the comma
/// of "Dear Ibrāhīm," stand before the ending.
fn file_name(name: &str) -> String {
    let (stem, ending) = [".md", ".markdown"]
        .iter()
        .find_map(|ending| {
            let at = name.len().checked_sub(ending.len())?;
            let found = name.get(at..)?;
            found
                .eq_ignore_ascii_case(ending)
                .then(|| (&name[..at], found))
        })
        .unwrap_or((name, ".md"));
    let plain: String = stem
        .chars()
        .filter(|c| !turns_direction(*c))
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => ' ',
            c if c.is_control() => ' ',
            c => c,
        })
        .collect();
    let words = plain.split_whitespace().collect::<Vec<_>>().join(" ");
    let words = within(words.trim_start_matches(['.', ' ']), NAME_BYTES)
        .trim_end_matches(['.', ' ', ',', ';', '،', '؛']);
    let words = if words.is_empty() { "Untitled" } else { words };
    format!("{words}{ending}")
}

/// Marks that nobody sees, and that could make a name read as another, ending and all.
fn turns_direction(c: char) -> bool {
    matches!(
        c,
        '\u{61c}' | '\u{200e}' | '\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}' | '\u{feff}'
    )
}

/// Cut between words where it can be, so that no letter loses its marks.
fn within(words: &str, bytes: usize) -> &str {
    if words.len() <= bytes {
        return words;
    }
    let ends = words.char_indices().map(|(at, c)| at + c.len_utf8());
    let head = &words[..ends.take_while(|end| *end <= bytes).last().unwrap_or(0)];
    head.rfind(' ').map_or(head, |space| &head[..space])
}

/// What an app on the iPhone's list is handed.
#[cfg(any(target_os = "ios", test))]
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Shape {
    /// The copy, under its name.
    File,
    /// Every letter of it, marks and all, as the page's own *Copy* takes it.
    Text,
    /// What a message says.
    Words,
}

/// The apps that send messages, by the names they have on the iPhone's list. Another app's part in
/// it is always named after the app.
#[cfg(any(target_os = "ios", test))]
const MESSAGES: [&str; 6] = [
    "com.apple.UIKit.activity.Message",
    MAIL,
    "net.whatsapp.",
    "ph.telegra.Telegraph",
    "org.whispersystems.signal",
    "com.facebook.Messenger",
];
#[cfg(any(target_os = "ios", test))]
const MAIL: &str = "com.apple.UIKit.activity.Mail";

/// A file in a chat is something to open, and nobody writes a letter to be opened. Whoever isn't
/// known here gets the file, as Files, AirDrop and Notes do.
#[cfg(any(target_os = "ios", test))]
fn shape_for(app: &str) -> Shape {
    if app == "com.apple.UIKit.activity.CopyToPasteboard" {
        Shape::Text
    } else if MESSAGES.iter().any(|name| app.starts_with(name)) {
        Shape::Words
    } else {
        Shape::File
    }
}

/// Shows the phone's own list of apps for this copy. Which one is picked, and what it does with
/// the text, is never told here. Android gives every app the file.
#[cfg(target_os = "android")]
pub fn offer(app: &AppHandle, copy: &Path, _: Option<&str>) -> Result<(), SaveError> {
    use tauri::Manager as _;

    #[derive(serde::Serialize)]
    struct Copy<'a> {
        path: &'a Path,
    }
    app.state::<crate::phone::android::Activity>()
        .0
        .run_mobile_plugin("share", Copy { path: copy })
        .map_err(|_| not_shown())
}

/// Shows the phone's own list of apps for this copy, and for the words that a message says of it.
/// Which app is picked, and what it does with the text, is told to nobody but the list.
#[cfg(target_os = "ios")]
pub fn offer(app: &AppHandle, copy: &Path, words: Option<&str>) -> Result<(), SaveError> {
    use std::sync::mpsc;

    use objc2::rc::Retained;
    use objc2::{MainThreadMarker, MainThreadOnly as _};
    use objc2_foundation::NSArray;
    use objc2_ui_kit::{UIActivityViewController, UIViewController};
    use tauri::Manager as _;

    let window = app.get_webview_window("main").ok_or_else(not_shown)?;
    let copy = copy.to_owned();
    let words = words.map(str::to_owned);
    let (answer, answered) = mpsc::channel();
    window
        .with_webview(move |webview| {
            let shown = || {
                let main = MainThreadMarker::new()?;
                let item = ios::Item::new(main, &copy, words.as_deref())?;
                // SAFETY: on iOS this is the webview's own UIViewController, which the window
                // keeps alive, and we're on the main thread.
                let page: Retained<UIViewController> =
                    unsafe { Retained::retain(webview.view_controller().cast()) }?;
                let items = NSArray::from_retained_slice(&[Retained::into_super(item)]);
                // SAFETY: Apple documents an item's source as one of the things that can be in it.
                let list = unsafe {
                    UIActivityViewController::initWithActivityItems_applicationActivities(
                        UIActivityViewController::alloc(main),
                        items.cast_unchecked(),
                        None,
                    )
                };
                // An iPad shows it as a bubble, and ends an app that doesn't say of what.
                if let Some(bubble) = list.popoverPresentationController() {
                    bubble.setSourceView(page.view().as_deref());
                }
                page.presentViewController_animated_completion(&list, true, None);
                Some(())
            };
            let _ = answer.send(shown());
        })
        .map_err(|_| not_shown())?;
    answered.recv().ok().flatten().ok_or_else(not_shown)
}

#[cfg(target_os = "ios")]
mod ios {
    use std::fs;
    use std::path::Path;

    use objc2::rc::Retained;
    use objc2::runtime::{AnyClass, AnyObject, NSObject, NSObjectProtocol};
    use objc2::{
        AnyThread as _, DefinedClass as _, MainThreadMarker, MainThreadOnly, define_class, msg_send,
    };
    use objc2_foundation::{NSItemProvider, NSString, NSURL};
    use objc2_ui_kit::{UIActivityItemSource, UIActivityViewController};

    use super::{MAIL, Shape, shape_for};

    pub struct Shapes {
        file: Retained<NSURL>,
        name: Retained<NSString>,
        text: Retained<NSString>,
        words: Option<Retained<NSString>>,
    }

    define_class!(
        // SAFETY: NSObject asks nothing of its subclasses, and this one has no `Drop`.
        #[unsafe(super(NSObject))]
        #[thread_kind = MainThreadOnly]
        #[ivars = Shapes]
        /// One text, in whichever shape suits the app that's picked.
        pub struct Item;

        // SAFETY: it has no requirements.
        unsafe impl NSObjectProtocol for Item {}

        // SAFETY: the signatures are the protocol's, and what is returned is what Apple documents
        // an activity to take: a file's URL, or a string.
        unsafe impl UIActivityItemSource for Item {
            /// Decides which apps are on the list, so it's what all of them were offered before.
            #[unsafe(method_id(activityViewControllerPlaceholderItem:))]
            fn placeholder(&self, _: &UIActivityViewController) -> Retained<AnyObject> {
                self.ivars().file.clone().into()
            }

            #[unsafe(method_id(activityViewController:itemForActivityType:))]
            fn item(
                &self,
                _: &UIActivityViewController,
                app: Option<&NSString>,
            ) -> Option<Retained<AnyObject>> {
                let shapes = self.ivars();
                let shape = app.map_or(Shape::File, |app| shape_for(&app.to_string()));
                Some(match (shape, &shapes.words) {
                    (Shape::Words, Some(words)) => words.clone().into(),
                    (Shape::Text, _) => shapes.text.clone().into(),
                    _ => shapes.file.clone().into(),
                })
            }

            #[unsafe(method_id(activityViewController:subjectForActivityType:))]
            fn subject(
                &self,
                _: &UIActivityViewController,
                app: Option<&NSString>,
            ) -> Retained<NSString> {
                if app.is_some_and(|app| app.to_string() == MAIL) {
                    self.ivars().name.clone()
                } else {
                    NSString::new()
                }
            }
        }

        impl Item {
            #[unsafe(method_id(activityViewControllerLinkMetadata:))]
            fn metadata(&self, _: &UIActivityViewController) -> Option<Retained<AnyObject>> {
                self.heading()
            }
        }
    );

    impl Item {
        pub fn new(
            main: MainThreadMarker,
            copy: &Path,
            words: Option<&str>,
        ) -> Option<Retained<Self>> {
            let text = String::from_utf8_lossy(&fs::read(copy).ok()?).into_owned();
            let item = Self::alloc(main).set_ivars(Shapes {
                file: NSURL::from_file_path(copy)?,
                name: NSString::from_str(&copy.file_stem()?.to_string_lossy()),
                text: NSString::from_str(text.trim_start_matches('\u{feff}')),
                words: words.map(NSString::from_str),
            });
            // SAFETY: this is NSObject's own `init`.
            unsafe { msg_send![super(item), init] }
        }

        /// What stands over the list: the text's name beside the sign of its file, as for a file
        /// that comes without a source. The class is the list's own, which has loaded it by the
        /// time it asks, and without one it makes do with the file.
        fn heading(&self) -> Option<Retained<AnyObject>> {
            let Shapes { file, name, .. } = self.ivars();
            let class = AnyClass::get(c"LPLinkMetadata")?;
            // SAFETY: the class and its four properties are Apple's documented ones, and each is
            // given what it's declared to hold.
            unsafe {
                let icon =
                    NSItemProvider::initWithContentsOfURL(NSItemProvider::alloc(), Some(file));
                let heading: Retained<AnyObject> = msg_send![class, new];
                let () = msg_send![&*heading, setTitle: &**name];
                let () = msg_send![&*heading, setURL: &**file];
                let () = msg_send![&*heading, setOriginalURL: &**file];
                let () = msg_send![&*heading, setIconProvider: icon.as_deref()];
                Some(heading)
            }
        }
    }
}

/// This computer has no such list, so the suites look at the copy itself, and at what a message
/// would say beside it.
#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub fn offer(_: &AppHandle, copy: &Path, words: Option<&str>) -> Result<(), SaveError> {
    let (Some(moment), Some(words)) = (copy.parent(), words) else {
        return Ok(());
    };
    fs::write(moment.with_extension("words"), words).map_err(|e| SaveError::from_io(&e))
}

#[cfg(any(target_os = "android", target_os = "ios"))]
fn not_shown() -> SaveError {
    SaveError::Other {
        detail: "the list of apps".to_owned(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt as _;

    const NOW: u64 = 1_798_000_000_000;

    fn scratch(test: &str) -> PathBuf {
        let cache = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("target/share-tests")
            .join(test);
        let _ = fs::remove_dir_all(&cache);
        fs::create_dir_all(&cache).unwrap();
        cache
    }

    fn made(cache: &Path) -> Vec<PathBuf> {
        let mut made: Vec<_> = fs::read_dir(cache.join("shared"))
            .unwrap()
            .map(|folder| folder.unwrap().path())
            .collect();
        made.sort();
        made
    }

    #[test]
    fn the_copy_has_the_very_bytes_and_a_name_people_can_read() {
        let cache = scratch("bytes");
        let bytes = "\u{feff}بِسْمِ ٱللَّهِ\r\ne\u{301}\r\n".as_bytes();
        let copy = copy(&cache, "رِسَالَة", bytes, NOW).unwrap();
        assert_eq!(fs::read(&copy).unwrap(), bytes);
        assert_eq!(copy.file_name().unwrap(), "رِسَالَة.md");
    }

    #[test]
    fn messages_get_the_words_and_everything_else_the_file() {
        for (app, shape) in [
            ("com.apple.UIKit.activity.Message", Shape::Words),
            ("com.apple.UIKit.activity.Mail", Shape::Words),
            ("net.whatsapp.WhatsApp.ShareExtension", Shape::Words),
            ("net.whatsapp.WhatsAppSMB.ShareExtension", Shape::Words),
            ("ph.telegra.Telegraph.Share", Shape::Words),
            ("org.whispersystems.signal.shareextension", Shape::Words),
            ("com.facebook.Messenger.ShareExtension", Shape::Words),
            ("com.apple.UIKit.activity.CopyToPasteboard", Shape::Text),
            ("com.apple.UIKit.activity.AirDrop", Shape::File),
            ("com.apple.DocumentManagerUICore.SaveToFiles", Shape::File),
            ("com.apple.mobilenotes.SharingExtension", Shape::File),
            ("org.example.writer.share", Shape::File),
            ("", Shape::File),
        ] {
            assert_eq!(shape_for(app), shape, "{app}");
        }
    }

    #[test]
    fn two_texts_of_one_name_and_moment_are_two_copies() {
        let cache = scratch("twice");
        let first = copy(&cache, "Bread", b"one", NOW).unwrap();
        let second = copy(&cache, "Bread", b"two", NOW).unwrap();
        assert_eq!(fs::read(first).unwrap(), b"one");
        assert_eq!(fs::read(second).unwrap(), b"two");
    }

    #[test]
    fn a_name_never_leads_out_of_the_copys_own_folder() {
        let cache = scratch("inside");
        for name in [
            "../../key",
            "/etc/passwd",
            "..",
            ".",
            "",
            "a/../../b.md",
            "..\\..\\b",
            "nul\0in it",
            "two\nlines",
            ".md",
            "....md",
            &"ص/".repeat(400),
        ] {
            let copy = copy(&cache, name, b"text", NOW).unwrap();
            let folder = copy.parent().unwrap();
            assert_eq!(folder.parent().unwrap(), cache.join("shared"), "{name:?}");
            assert_eq!(fs::read_dir(folder).unwrap().count(), 1, "{name:?}");
            assert!(copy.is_file(), "{name:?}");
        }
        assert_eq!(fs::read_dir(&cache).unwrap().count(), 1);
    }

    #[test]
    fn a_name_is_one_that_other_systems_take() {
        for (name, expected) in [
            ("How will we think", "How will we think.md"),
            ("Dear Ibrāhīm,", "Dear Ibrāhīm.md"),
            ("إلى أخي،", "إلى أخي.md"),
            ("Zuhd: what is it?", "Zuhd what is it.md"),
            ("\"Yes\" and/or <no>", "Yes and or no.md"),
            ("To be continued...", "To be continued.md"),
            (".hidden", "hidden.md"),
            ("", "Untitled.md"),
            ("???", "Untitled.md"),
            ("On patience.md", "On patience.md"),
            ("مسودة.MARKDOWN", "مسودة.MARKDOWN"),
            ("notes.txt", "notes.txt.md"),
            (".md", "Untitled.md"),
            ("a\u{202e}dm.exe", "adm.exe.md"),
            ("می\u{200c}خواهم", "می\u{200c}خواهم.md"),
        ] {
            assert_eq!(file_name(name), expected, "{name:?}");
        }
    }

    #[test]
    fn a_long_name_is_cut_between_words() {
        let sentence = "ٱلرَّحْمَٰنِ ".repeat(40);
        let name = file_name(&sentence);
        assert!(name.len() <= NAME_BYTES + 3);
        let words = name.strip_suffix(".md").unwrap();
        assert!(words.split(' ').all(|word| word == "ٱلرَّحْمَٰنِ"), "{words}");
        // One word that's longer than a name can be: at least it's whole letters.
        assert_eq!(
            file_name(&"ص".repeat(300)),
            format!("{}.md", "ص".repeat(NAME_BYTES / 2))
        );
    }

    #[test]
    fn a_copy_that_cannot_be_made_leaves_nothing_and_says_why() {
        let cache = scratch("refused");
        let folder = cache.join("shared");
        fs::create_dir(&folder).unwrap();
        fs::set_permissions(&folder, fs::Permissions::from_mode(0o500)).unwrap();
        let refused = copy(&cache, "Bread", b"text", NOW).unwrap_err();
        fs::set_permissions(&folder, fs::Permissions::from_mode(0o700)).unwrap();
        assert_eq!(SaveError::from_io(&refused), SaveError::PermissionDenied);
        assert!(made(&cache).is_empty());
    }

    #[test]
    fn a_copy_goes_after_a_day_and_not_before() {
        let cache = scratch("sweep");
        let old = copy(&cache, "Old", b"old", NOW - KEPT_MS - 1).unwrap();
        let ahead = copy(&cache, "Ahead", b"ahead", NOW + KEPT_MS + 1).unwrap();
        let waiting = copy(&cache, "Waiting", b"waiting", NOW - KEPT_MS).unwrap();
        fs::create_dir(cache.join("shared/not ours")).unwrap();
        sweep(&cache, NOW);
        assert!(!old.exists() && !ahead.exists());
        assert_eq!(fs::read(&waiting).unwrap(), b"waiting");
        assert_eq!(made(&cache).len(), 2);
        // There's nothing to clear before the first text is shared.
        sweep(&cache.join("nowhere"), NOW);
    }
}
