//! What a writer can change here: only what the phone doesn't already ask its owner for every app,
//! as it does for light and dark, the size of the type and the keyboard (ADR-0030). Each field
//! falls back alone, so a damaged or older file never costs the rest.

use std::fs;
use std::io;
use std::path::Path;

use serde::de::DeserializeOwned;
use serde::{Deserialize, Deserializer, Serialize};

use crate::store;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Profile {
    #[default]
    Duo,
    Serif,
    PlexArabic,
    Amiri,
}

/// Not a `bool`, because a field falls back to its type's default, and this one starts on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Switch {
    #[default]
    On,
    Off,
}

/// And this one is off until somebody asks for it.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Extra {
    #[default]
    Off,
    On,
}

/// What a page begins with. On a phone the Basmallah (ADR-0008) is there for whoever asks for it.
/// It was on by itself before, and every file said so under another name, `basmallah`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Opening {
    #[default]
    Plain,
    Basmallah,
}

/// What stays lit around the caret while the rest of the page dims (Zuhd mode), or the whole page.
/// It was the whole page by itself before, and every file said so under another name, `zuhd`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Lit {
    #[default]
    Paragraph,
    Sentence,
    Page,
}

/// A value this version doesn't know becomes the default, leaving the other fields alone.
pub fn lenient<'de, D, T>(deserializer: D) -> Result<T, D::Error>
where
    D: Deserializer<'de>,
    T: DeserializeOwned + Default,
{
    let value = serde_json::Value::deserialize(deserializer)?;
    Ok(serde_json::from_value(value).unwrap_or_default())
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    #[serde(deserialize_with = "lenient")]
    pub profile: Profile,
    #[serde(deserialize_with = "lenient")]
    pub lit: Lit,
    #[serde(deserialize_with = "lenient")]
    pub typewriter: Switch,
    /// The letters of transliteration, over the keyboard.
    #[serde(deserialize_with = "lenient")]
    pub transliteration: Extra,
    #[serde(deserialize_with = "lenient")]
    pub opening: Opening,
}

pub fn load(root: &Path) -> Settings {
    fs::read(root.join("settings.json"))
        .ok()
        .and_then(|json| serde_json::from_slice(&json).ok())
        .unwrap_or_default()
}

pub fn save(root: &Path, settings: &Settings) -> io::Result<()> {
    fs::create_dir_all(root)?;
    let json = serde_json::to_vec(settings).map_err(io::Error::other)?;
    store::replace(root, &root.join("settings.json"), &json)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scratch(test: &str) -> std::path::PathBuf {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("target/settings-tests")
            .join(test);
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn round_trips_and_starts_from_defaults() {
        let dir = scratch("round");
        assert_eq!(load(&dir), Settings::default());
        let chosen = Settings {
            profile: Profile::PlexArabic,
            lit: Lit::Sentence,
            typewriter: Switch::Off,
            transliteration: Extra::On,
            opening: Opening::Basmallah,
        };
        save(&dir, &chosen).unwrap();
        assert_eq!(load(&dir), chosen);
    }

    #[test]
    fn damage_costs_only_what_is_damaged() {
        let dir = scratch("damage");
        fs::write(dir.join("settings.json"), b"{").unwrap();
        assert_eq!(load(&dir), Settings::default());
        fs::write(
            dir.join("settings.json"),
            br#"{"profile":"helvetica","lit":"page","opening":"basmallah","typewriter":false,"later":1}"#,
        )
        .unwrap();
        let settings = load(&dir);
        assert_eq!(settings.profile, Profile::Duo);
        assert_eq!(settings.lit, Lit::Page);
        assert_eq!(settings.opening, Opening::Basmallah);
        assert_eq!(settings.typewriter, Switch::On);
    }

    #[test]
    fn a_file_from_before_does_not_choose_what_nobody_chose() {
        let dir = scratch("before");
        fs::write(
            dir.join("settings.json"),
            br#"{"theme":"dark","profile":"serif","size":"large","zuhd":"off","basmallah":"on"}"#,
        )
        .unwrap();
        let settings = load(&dir);
        assert_eq!(settings.opening, Opening::Plain);
        assert_eq!(settings.lit, Lit::Paragraph);
        assert_eq!(settings.profile, Profile::Serif);
    }
}
