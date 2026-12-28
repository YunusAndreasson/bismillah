//! A link that somebody taps opens in the phone's own browser, or begins a letter in its mail app
//! (ADR-0033). The app has no network of its own: it hands over the address, and never more.

use tauri::{AppHandle, Url};

/// An address that this leads to, unless it leads somewhere else than to a page or a letter. The
/// others could start an app and have it do something, and a text can come from anybody.
fn outside(address: &str) -> Option<Url> {
    let url = Url::parse(address).ok()?;
    matches!(url.scheme(), "http" | "https" | "mailto").then_some(url)
}

/// Whether the phone opened it.
pub fn open(app: &AppHandle, address: &str) -> bool {
    outside(address).is_some_and(|url| hand_over(app, &url))
}

#[cfg(target_os = "android")]
fn hand_over(app: &AppHandle, url: &Url) -> bool {
    use tauri::Manager as _;

    #[derive(serde::Serialize)]
    struct Link<'a> {
        address: &'a str,
    }
    let activity = app.state::<crate::phone::android::Activity>();
    let link = Link {
        address: url.as_str(),
    };
    activity.0.run_mobile_plugin::<()>("open", link).is_ok()
}

#[cfg(target_os = "ios")]
fn hand_over(app: &AppHandle, url: &Url) -> bool {
    use std::sync::mpsc;

    use block2::RcBlock;
    use objc2::MainThreadMarker;
    use objc2::runtime::Bool;
    use objc2_foundation::{NSDictionary, NSString, NSURL};
    use objc2_ui_kit::UIApplication;

    let address = url.to_string();
    let (answer, answered) = mpsc::channel();
    let asked = app.run_on_main_thread(move || {
        let url = NSURL::URLWithString(&NSString::from_str(&address));
        let (Some(main), Some(url)) = (MainThreadMarker::new(), url) else {
            return;
        };
        let opened = RcBlock::new(move |opened: Bool| {
            let _ = answer.send(opened.as_bool());
        });
        // SAFETY: there are no options whose type could be wrong.
        unsafe {
            UIApplication::sharedApplication(main).openURL_options_completionHandler(
                &url,
                &NSDictionary::new(),
                Some(&opened),
            );
        }
    });
    // Nobody is left to answer if it was never asked.
    asked.is_ok() && answered.recv().unwrap_or(false)
}

/// This computer's browser stays closed. The suites look at what it would have been given.
#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn hand_over(app: &AppHandle, url: &Url) -> bool {
    use tauri::Manager as _;

    let cache = app.path().app_cache_dir();
    cache.is_ok_and(|cache| {
        std::fs::create_dir_all(&cache).is_ok()
            && std::fs::write(cache.join("opened"), url.as_str()).is_ok()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_page_or_a_letter_opens() {
        for (address, opens) in [
            ("https://example.org/a?b=c#d", "https://example.org/a?b=c#d"),
            ("http://example.org", "http://example.org/"),
            ("HTTPS://Example.org/A", "https://example.org/A"),
            ("mailto:her@example.org", "mailto:her@example.org"),
            (
                "https://ar.wikipedia.org/wiki/أمانة",
                "https://ar.wikipedia.org/wiki/%D8%A3%D9%85%D8%A7%D9%86%D8%A9",
            ),
        ] {
            assert_eq!(outside(address).unwrap().as_str(), opens);
        }
    }

    #[test]
    fn nothing_else_does() {
        for address in [
            "",
            "chapter.md",
            "/etc/passwd",
            "#part",
            "www.example.org",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "data:text/html,hi",
            "tel:123",
            "sms:123",
            "facetime:123",
            "shortcuts://run-shortcut?name=x",
            "intent://x#Intent;scheme=http;end",
            "content://org.example/1",
            "https://",
        ] {
            assert!(outside(address).is_none(), "{address}");
        }
    }
}
