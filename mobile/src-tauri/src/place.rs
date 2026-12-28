//! Where the writer was, so that the app comes back to the same page: a phone ends an app it
//! needs the memory of, without asking. Losing it costs a scroll and nothing else.

use std::fs;
use std::io;
use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::store;

const FILE: &str = "place.json";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Page {
    /// One of the writer's own texts, by its ID.
    Own { id: String },
    /// A received text, by its digest.
    Received { digest: String },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Place {
    pub page: Page,
    /// The first character in view, in UTF-16 code units.
    pub top: u32,
}

pub fn load(root: &Path) -> Option<Place> {
    store::read_json(&root.join(FILE)).ok().flatten()
}

pub fn save(root: &Path, place: &Place) -> io::Result<()> {
    fs::create_dir_all(root)?;
    let json = serde_json::to_vec(place).map_err(io::Error::other)?;
    store::replace(root, &root.join(FILE), &json)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn comes_back_to_the_same_page_and_forgets_a_damaged_one() {
        let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("target/place-tests");
        let _ = fs::remove_dir_all(&root);
        assert_eq!(load(&root), None);
        for page in [
            Page::Own {
                id: "0123456789ab".into(),
            },
            Page::Received {
                digest: "ab".repeat(32),
            },
        ] {
            let place = Place { page, top: 1_204 };
            save(&root, &place).unwrap();
            assert_eq!(load(&root), Some(place));
        }
        fs::write(root.join(FILE), br#"{"page":{"kind":"later"},"top":1}"#).unwrap();
        assert_eq!(load(&root), None);
    }
}
