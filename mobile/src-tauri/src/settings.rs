//! What a phone can change: the look of the page (mobile/PLAN.md, M3) and how it behaves
//! while it's written on (ADR-0027). Each field falls back alone, so a damaged or older file
//! never costs the rest.

use std::fs;
use std::io;
use std::path::Path;

use serde::de::DeserializeOwned;
use serde::{Deserialize, Deserializer, Serialize};

use crate::store;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    #[default]
    System,
    Light,
    Dark,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Profile {
    #[default]
    Duo,
    Serif,
    PlexArabic,
    Amiri,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Step {
    Small,
    #[default]
    Medium,
    Large,
}

/// Not a `bool`, because a field falls back to its type's default, and these start on.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Switch {
    #[default]
    On,
    Off,
}

/// What stays lit around the caret while the rest of the page dims.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Zuhd {
    #[default]
    Off,
    Paragraph,
    Sentence,
}

/// A value this version doesn't know becomes the default, leaving the other fields alone.
fn lenient<'de, D, T>(deserializer: D) -> Result<T, D::Error>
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
    pub theme: Theme,
    #[serde(deserialize_with = "lenient")]
    pub profile: Profile,
    #[serde(deserialize_with = "lenient")]
    pub size: Step,
    #[serde(deserialize_with = "lenient")]
    pub margins: Step,
    #[serde(deserialize_with = "lenient")]
    pub zuhd: Zuhd,
    #[serde(deserialize_with = "lenient")]
    pub basmallah: Switch,
    #[serde(deserialize_with = "lenient")]
    pub typewriter: Switch,
    #[serde(deserialize_with = "lenient")]
    pub smart_punctuation: Switch,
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
            theme: Theme::Dark,
            profile: Profile::PlexArabic,
            size: Step::Large,
            margins: Step::Small,
            zuhd: Zuhd::Sentence,
            basmallah: Switch::Off,
            typewriter: Switch::Off,
            smart_punctuation: Switch::Off,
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
            br#"{"theme":"sepia","size":"large","basmallah":"off","typewriter":false,"later":1}"#,
        )
        .unwrap();
        let settings = load(&dir);
        assert_eq!(settings.theme, Theme::System);
        assert_eq!(settings.size, Step::Large);
        assert_eq!(settings.basmallah, Switch::Off);
        assert_eq!(settings.typewriter, Switch::On);
        // A file from before the phone could be written on.
        assert_eq!(settings.smart_punctuation, Switch::On);
        assert_eq!(settings.zuhd, Zuhd::Off);
    }
}
