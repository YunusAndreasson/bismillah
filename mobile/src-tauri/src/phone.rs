//! What the phone itself does for the page (ADR-0030): it answers a finger, and it puts its clock
//! away while somebody writes. Neither is worth a word when it fails, so nothing here can.

use serde::{Deserialize, Serialize};
#[cfg(not(target_os = "android"))]
use tauri::AppHandle;

/// What a finger is told. How that feels is the phone's affair, and whether it's felt at all is
/// its owner's, who can turn it off for every app.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Touch {
    /// Another value is chosen.
    Chosen,
    /// Whatever the finger holds goes away as soon as it lets go.
    Loose,
    /// What was waited for is here.
    Arrived,
    /// It didn't work.
    Failed,
}

#[cfg(target_os = "android")]
pub use android::{clock, touch};

#[cfg(target_os = "android")]
pub mod android {
    use serde::Serialize;
    use tauri::plugin::{Builder, PluginHandle, TauriPlugin};
    use tauri::{AppHandle, Manager as _, Wry};

    use super::Touch;

    /// The part in Kotlin (gen/android, `PhonePlugin.kt`). The page has no permission to call it.
    pub struct Activity(pub PluginHandle<Wry>);

    #[derive(Serialize)]
    struct Felt {
        touch: Touch,
    }

    #[derive(Serialize)]
    struct Clock {
        shown: bool,
    }

    pub fn plugin() -> TauriPlugin<Wry> {
        Builder::new("phone")
            .setup(|app, api| {
                let activity =
                    api.register_android_plugin("org.bismillah.reader", "PhonePlugin")?;
                app.manage(Activity(activity));
                Ok(())
            })
            .build()
    }

    pub fn touch(app: &AppHandle, touch: Touch) {
        let activity = app.state::<Activity>();
        let _ = activity.0.run_mobile_plugin::<()>("touch", Felt { touch });
    }

    pub fn clock(app: &AppHandle, shown: bool) {
        let activity = app.state::<Activity>();
        let _ = activity.0.run_mobile_plugin::<()>("clock", Clock { shown });
    }
}

#[cfg(target_os = "ios")]
#[expect(deprecated, reason = "its successor begins with iOS 17.5")]
pub fn touch(app: &AppHandle, touch: Touch) {
    use objc2::{MainThreadMarker, MainThreadOnly as _};
    use objc2_ui_kit::{
        UIImpactFeedbackGenerator, UIImpactFeedbackStyle, UINotificationFeedbackGenerator,
        UINotificationFeedbackType, UISelectionFeedbackGenerator,
    };

    let _ = app.run_on_main_thread(move || {
        let Some(main) = MainThreadMarker::new() else {
            return;
        };
        let news = |kind| UINotificationFeedbackGenerator::new(main).notificationOccurred(kind);
        match touch {
            Touch::Chosen => UISelectionFeedbackGenerator::new(main).selectionChanged(),
            Touch::Loose => UIImpactFeedbackGenerator::initWithStyle(
                UIImpactFeedbackGenerator::alloc(main),
                UIImpactFeedbackStyle::Soft,
            )
            .impactOccurred(),
            Touch::Arrived => news(UINotificationFeedbackType::Success),
            Touch::Failed => news(UINotificationFeedbackType::Error),
        }
    });
}

/// The bar with the time and the network. It fades, as the page's own top line does.
#[cfg(target_os = "ios")]
pub fn clock(app: &AppHandle, shown: bool) {
    use block2::RcBlock;
    use objc2::rc::Retained;
    use objc2::runtime::NSObjectProtocol as _;
    use objc2::{MainThreadMarker, msg_send, sel};
    use objc2_ui_kit::{UIView, UIViewController};
    use tauri::Manager as _;

    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let _ = window.with_webview(move |webview| {
        // SAFETY: on iOS this is the webview's own UIViewController, which the window keeps
        // alive, and we're on the main thread.
        let page: Option<Retained<UIViewController>> =
            unsafe { Retained::retain(webview.view_controller().cast()) };
        let (Some(page), Some(main)) = (page, MainThreadMarker::new()) else {
            return;
        };
        if !page.respondsToSelector(sel!(setPrefersStatusBarHidden:)) {
            return;
        }
        let change = RcBlock::new(move || {
            // SAFETY: it has this setter, which takes a BOOL and tells UIKit to look again
            // (tao, `platform_impl/ios/view.rs`).
            let () = unsafe { msg_send![&*page, setPrefersStatusBarHidden: !shown] };
        });
        UIView::animateWithDuration_animations(0.2, &change, main);
    });
}

/// This computer has neither.
#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub fn touch(_: &AppHandle, _: Touch) {}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub fn clock(_: &AppHandle, _: bool) {}
