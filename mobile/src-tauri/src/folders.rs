//! The writer's folders (ADR-0033), in `folders.json`, where one is also kept while nothing is in
//! it. A text's note says which it's in (`writing.rs`), by a key that never changes: the name that
//! the folder was made with. What it goes by stands here alone, so renaming or deleting one is a
//! single write, and there's no moment at which that is true for some of its texts and not yet for
//! others.

use std::fs;
use std::io;
use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::search::folded;
use crate::store;

const FILE: &str = "folders.json";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
struct Folder {
    key: String,
    name: String,
    /// It's deleted, and notes still have its key: their texts are in no folder now, and are in
    /// this one again if somebody wants it back.
    #[serde(default)]
    deleted: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Folders(Vec<Folder>);

/// Names are the same if searching takes them for the same (src/core/fuzzy.ts). Of one that's only
/// marks nothing would be left to compare.
fn same(one: &str, other: &str) -> bool {
    let compared = folded(one);
    one == other || (!compared.is_empty() && compared == folded(other))
}

impl Folders {
    /// A lost or damaged file costs the names that were changed. A key is a name as well.
    pub fn load(root: &Path) -> io::Result<Self> {
        Ok(Self(
            store::read_json(&root.join(FILE))?.unwrap_or_default(),
        ))
    }

    pub fn save(&self, root: &Path) -> io::Result<()> {
        fs::create_dir_all(root)?;
        let json = serde_json::to_vec(&self.0).map_err(io::Error::other)?;
        store::replace(root, &root.join(FILE), &json)
    }

    /// What a folder goes by, or `None` if it was deleted.
    pub fn name(&self, key: &str) -> Option<String> {
        match self.0.iter().find(|folder| folder.key == key) {
            Some(folder) => (!folder.deleted).then(|| folder.name.clone()),
            None => Some(key.to_owned()),
        }
    }

    pub fn names(&self) -> Vec<String> {
        let there = self.0.iter().filter(|folder| !folder.deleted);
        there.map(|folder| folder.name.clone()).collect()
    }

    /// Takes in a folder that only a note knows of, as the app before this file wrote them.
    pub fn adopt(&mut self, key: &str) {
        if !self.0.iter().any(|folder| folder.key == key) {
            self.0.push(Folder {
                key: key.to_owned(),
                name: key.to_owned(),
                deleted: false,
            });
        }
    }

    /// Forgets the deleted ones that no note has the key of.
    pub fn forget(&mut self, noted: impl Fn(&str) -> bool) {
        self.0
            .retain(|folder| !folder.deleted || noted(&folder.key));
    }

    /// The key of the folder with this name, which is made if there's none.
    pub fn key(&mut self, name: &str) -> String {
        if let Some(folder) = self.there(name) {
            return folder.key.clone();
        }
        // Another may have been made with this name, and have been renamed or deleted since.
        let mut key = name.to_owned();
        for next in 2_u32.. {
            if !self.0.iter().any(|folder| folder.key == key) {
                break;
            }
            key = format!("{name} {next}");
        }
        self.0.push(Folder {
            key: key.clone(),
            name: name.to_owned(),
            deleted: false,
        });
        key
    }

    /// Whether it could be renamed: another may have that name.
    pub fn rename(&mut self, from: &str, to: &str) -> bool {
        let key = self.key(from);
        let other =
            |folder: &Folder| folder.key != key && !folder.deleted && same(&folder.name, to);
        if self.0.iter().any(other) {
            return false;
        }
        if let Some(folder) = self.0.iter_mut().find(|folder| folder.key == key) {
            to.clone_into(&mut folder.name);
        }
        true
    }

    /// Its texts are in none then.
    pub fn delete(&mut self, name: &str) {
        let key = self.key(name);
        if let Some(folder) = self.0.iter_mut().find(|folder| folder.key == key) {
            folder.deleted = true;
        }
    }

    /// Takes back that a folder was deleted, with the texts that were in it. One that had none may
    /// be forgotten already, and is made again.
    pub fn restore(&mut self, name: &str) {
        let last = |folder: &&mut Folder| folder.deleted && folder.name == name;
        if self.there(name).is_some() {
            return;
        }
        match self.0.iter_mut().rev().find(last) {
            Some(folder) => folder.deleted = false,
            None => {
                self.key(name);
            }
        }
    }

    fn there(&self, name: &str) -> Option<&Folder> {
        let is = |folder: &&Folder| !folder.deleted && same(&folder.name, name);
        self.0.iter().find(is)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scratch(test: &str) -> std::path::PathBuf {
        let root = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("target/folders-tests")
            .join(test);
        let _ = fs::remove_dir_all(&root);
        root
    }

    #[test]
    fn a_folder_keeps_its_key_whatever_it_goes_by() {
        let mut folders = Folders::default();
        let letters = folders.key("Letters");
        assert_eq!(folders.key("letters"), letters);
        assert!(folders.rename("Letters", "Letters home"));
        assert_eq!(folders.name(&letters).as_deref(), Some("Letters home"));
        // Another one may then be made with the name that this one had.
        let anew = folders.key("Letters");
        assert_ne!(anew, letters);
        assert_eq!(folders.name(&anew).as_deref(), Some("Letters"));
        assert_eq!(folders.names(), ["Letters home", "Letters"]);
    }

    #[test]
    fn two_folders_never_have_one_name() {
        let mut folders = Folders::default();
        folders.key("Letters");
        let tafsir = folders.key("تَفْسِير");
        assert_eq!(folders.key("تفسير"), tafsir);
        assert!(!folders.rename("تفسير", "LETTERS"));
        assert_eq!(folders.names(), ["Letters", "تَفْسِير"]);
        // Its own name in other letters is only its own.
        assert!(folders.rename("تَفْسِير", "تفسير"));
        assert!(folders.rename("Letters", "Letters"));
        assert_eq!(folders.names(), ["Letters", "تفسير"]);
        // Nothing would be left of these to compare.
        assert_ne!(folders.key("***"), folders.key("**"));
    }

    #[test]
    fn a_deleted_folder_comes_back_with_its_key() {
        let mut folders = Folders::default();
        let letters = folders.key("Letters");
        folders.delete("Letters");
        assert_eq!(folders.name(&letters), None);
        assert_eq!(folders.names(), [] as [&str; 0]);
        folders.restore("Letters");
        assert_eq!(folders.name(&letters).as_deref(), Some("Letters"));

        // A new one of that name isn't the old one, and doesn't bring back what was in it.
        folders.delete("Letters");
        let anew = folders.key("Letters");
        assert_ne!(anew, letters);
        folders.restore("Letters");
        assert_eq!(folders.name(&letters), None);
        assert_eq!(folders.names(), ["Letters"]);
    }

    #[test]
    fn a_deleted_folder_is_forgotten_once_no_note_has_its_key() {
        let mut folders = Folders::default();
        let letters = folders.key("Letters");
        folders.key("Poems");
        folders.delete("Letters");
        folders.forget(|key| key == letters);
        assert_eq!(folders.name(&letters), None);
        folders.forget(|_| false);
        assert_eq!(folders.0.len(), 1);
        folders.restore("Letters");
        assert_eq!(folders.names(), ["Poems", "Letters"]);
    }

    #[test]
    fn what_a_note_alone_knows_of_is_a_folder_by_its_key() {
        let mut folders = Folders::default();
        assert_eq!(folders.name("Letters").as_deref(), Some("Letters"));
        folders.adopt("Letters");
        folders.adopt("Letters");
        assert_eq!(folders.names(), ["Letters"]);
    }

    #[test]
    fn a_lost_or_damaged_file_costs_only_the_names_that_were_changed() {
        let root = scratch("damage");
        assert_eq!(Folders::load(&root).unwrap(), Folders::default());
        let mut folders = Folders::default();
        folders.key("Letters");
        folders.rename("Letters", "رسائل");
        folders.save(&root).unwrap();
        assert_eq!(Folders::load(&root).unwrap(), folders);
        fs::write(root.join(FILE), b"[{").unwrap();
        let left = Folders::load(&root).unwrap();
        assert_eq!(left.name("Letters").as_deref(), Some("Letters"));
    }
}
