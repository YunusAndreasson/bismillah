//! What the desktop and the phone (ADR-0027) must do alike with a writer's text: read a
//! file's bytes as the editor's text, write that text back as the same kind of bytes, and
//! name a failed save the same way (ARCHITECTURE.md §5, ADR-0006). Nothing here touches a
//! file: each app writes in its own way.

use serde::Serialize;
use std::io::{self, ErrorKind};

/// The line ending a file uses, detected on open and written back on save.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum LineEnding {
    Lf,
    Crlf,
    Cr,
}

impl LineEnding {
    fn as_str(self) -> &'static str {
        match self {
            LineEnding::Lf => "\n",
            LineEnding::Crlf => "\r\n",
            LineEnding::Cr => "\r",
        }
    }
}

/// A file's bytes split into the editor's text and the details needed to write them back.
#[derive(Debug, PartialEq, Eq)]
pub struct Decoded {
    /// The text with every line break as `\n`, as CodeMirror holds it.
    pub text: String,
    pub line_ending: LineEnding,
    /// The file used more than one line ending; saving writes `line_ending` throughout.
    pub mixed_line_endings: bool,
    pub bom: bool,
    /// False when the file isn't valid UTF-8. `text` is then a lossy rendering for reading
    /// only, and the document must never be saved (ARCHITECTURE.md §5.3).
    pub utf8: bool,
}

const BOM: &[u8] = b"\xEF\xBB\xBF";

/// Splits a file into text and line-ending details. Line breaks are recognised exactly
/// as CodeMirror recognises them (`\r\n`, `\r`, `\n`), so `encode(decode(b))` gives back
/// `b` for every file with a single line-ending style.
pub fn decode(bytes: &[u8]) -> Decoded {
    let (bom, body) = match bytes.strip_prefix(BOM) {
        Some(rest) => (true, rest),
        None => (false, bytes),
    };
    let (raw, utf8) = match std::str::from_utf8(body) {
        Ok(s) => (std::borrow::Cow::Borrowed(s), true),
        Err(_) => (String::from_utf8_lossy(body), false),
    };
    // A CR cannot occur inside a multibyte UTF-8 character. Ordinary LF files
    // already have CodeMirror's line endings, including lossy read-only text.
    if !body.contains(&b'\r') {
        return Decoded {
            text: raw.into_owned(),
            line_ending: LineEnding::Lf,
            mixed_line_endings: false,
            bom,
            utf8,
        };
    }
    // Copy intact UTF-8 spans between carriage returns. Each CRLF accounts
    // for one of the LF bytes, so it must not also count as a bare LF.
    let mut lf = body.iter().filter(|&&b| b == b'\n').count();
    let (mut crlf, mut cr) = (0usize, 0usize);
    let mut text = String::with_capacity(raw.len());
    let mut rest = raw.as_ref();
    while let Some((line, tail)) = rest.split_once('\r') {
        text.push_str(line);
        text.push('\n');
        if let Some(next) = tail.strip_prefix('\n') {
            lf -= 1;
            crlf += 1;
            rest = next;
        } else {
            cr += 1;
            rest = tail;
        }
    }
    text.push_str(rest);
    // The most frequent style wins; ties and files without line breaks use LF.
    let line_ending = if crlf > lf && crlf >= cr {
        LineEnding::Crlf
    } else if cr > lf && cr > crlf {
        LineEnding::Cr
    } else {
        LineEnding::Lf
    };
    let styles = [lf, crlf, cr].iter().filter(|&&n| n > 0).count();
    Decoded {
        text,
        line_ending,
        mixed_line_endings: styles > 1,
        bom,
        utf8,
    }
}

/// The bytes to write for the editor's text: `\n` becomes the file's line ending, and
/// the BOM is restored if the file had one. Nothing else changes.
pub fn encode(text: &str, line_ending: LineEnding, bom: bool) -> Vec<u8> {
    let mut out = Vec::with_capacity(text.len() + if bom { 3 } else { 0 });
    if bom {
        out.extend_from_slice(BOM);
    }
    if line_ending == LineEnding::Lf {
        out.extend_from_slice(text.as_bytes());
    } else {
        for (i, line) in text.split('\n').enumerate() {
            if i > 0 {
                out.extend_from_slice(line_ending.as_str().as_bytes());
            }
            out.extend_from_slice(line.as_bytes());
        }
    }
    out
}

/// A save failure, explained to the writer in plain words by the UI (DESIGN.md §14).
/// Carries no document text and no paths, so it can be logged.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, thiserror::Error)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum SaveError {
    #[error("the disk is full")]
    DiskFull,
    #[error("the volume is read-only")]
    ReadOnlyVolume,
    #[error("permission denied")]
    PermissionDenied,
    #[error("the file was moved or deleted")]
    Removed,
    #[error("the folder is unavailable")]
    Unavailable,
    #[error("the file changed on disk")]
    Conflict,
    #[error("the file isn't UTF-8 text")]
    NotUtf8,
    #[error("the document isn't saved to a file")]
    NotAFile,
    #[error("the document is no longer open")]
    Closed,
    #[error("a file with that name already exists")]
    Exists,
    /// On the stick: a place outside the library (appliance.rs, `allows`).
    #[error("it is outside the library")]
    Outside,
    #[error("input/output error ({detail})")]
    Other { detail: String },
}

impl SaveError {
    /// Classifies an I/O error. Only the error kind is kept, never a path.
    pub fn from_io(e: &io::Error) -> Self {
        match e.kind() {
            ErrorKind::StorageFull | ErrorKind::QuotaExceeded | ErrorKind::FileTooLarge => {
                SaveError::DiskFull
            }
            ErrorKind::ReadOnlyFilesystem => SaveError::ReadOnlyVolume,
            ErrorKind::PermissionDenied => SaveError::PermissionDenied,
            ErrorKind::AlreadyExists => SaveError::Exists,
            // The folder itself is gone: removed, or its volume unmounted.
            ErrorKind::NotFound | ErrorKind::NotADirectory | ErrorKind::StaleNetworkFileHandle => {
                SaveError::Unavailable
            }
            kind => SaveError::Other {
                detail: format!("{kind:?}"),
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const VOCALISED: &str = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ — mixed with *English*, ḥadīth and ʿilm.\n";

    #[test]
    fn round_trips_every_single_style_file_byte_for_byte() {
        let cases: &[&[u8]] = &[
            b"",
            b"no newline at the end",
            b"line one\nline two\n",
            b"line one\r\nline two\r\n\r\n",
            b"old mac\rstyle\r",
            b"\xEF\xBB\xBFwith a BOM\r\nand CRLF\r\n",
            b"\xEF\xBB\xBFwith a BOM\nand LF\n",
            VOCALISED.as_bytes(),
            "قُلْ هُوَ ٱللَّهُ أَحَدٌ\r\nٱللَّهُ ٱلصَّمَدُ\r\n".as_bytes(),
            "e\u{301} vs \u{e9}, \u{fdfd}, emoji 👩🏽‍💻, ZWJ\u{200d}, NBSP\u{a0}\n".as_bytes(),
        ];
        for &bytes in cases {
            let d = decode(bytes);
            assert!(!d.mixed_line_endings);
            assert_eq!(encode(&d.text, d.line_ending, d.bom), bytes, "{bytes:?}");
        }
    }

    #[test]
    fn decodes_line_breaks_as_codemirror_does() {
        let d = decode(b"a\r\nb\rc\nd");
        assert_eq!(d.text, "a\nb\nc\nd");
        assert!(d.mixed_line_endings);
        assert_eq!(decode(b"a\r\nb\r\nc\n").line_ending, LineEnding::Crlf);
        assert_eq!(decode(b"a\nb\nc\r\n").line_ending, LineEnding::Lf);
    }

    #[test]
    fn preserves_mixed_text_across_adjacent_and_trailing_breaks() {
        let d = decode("أ\r\n\rب\n\r\n\r\n".as_bytes());
        assert_eq!(d.text, "أ\n\nب\n\n\n");
        assert_eq!(d.line_ending, LineEnding::Crlf);
        assert!(d.mixed_line_endings);
        let invalid = decode(b"\xff\r\nA\r\r");
        assert!(!invalid.utf8);
        assert_eq!(invalid.text, "\u{fffd}\nA\n\n");
        assert_eq!(invalid.line_ending, LineEnding::Cr);
    }
}
