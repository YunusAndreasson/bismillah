mod folders;
mod key;
mod links;
mod phone;
mod place;
mod search;
mod settings;
mod share;
mod store;
mod writing;

use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::{Mutex, PoisonError};
use std::time::{SystemTime, UNIX_EPOCH};

use bismillah_print::{Receiver, Refusal, Step, digest};
use bismillah_text::SaveError;
use phone::Touch;
use place::Place;
use serde::Serialize;
use settings::Settings;
use store::{About, Document, Library, RunProgress};
use tauri::{AppHandle, Manager as _, State};
use writing::{Listing, Origin, Writing};

/// One print being gathered, however many frames it takes. The lock is held while a text
/// is stored too, and while listing, because a listing clears temporary files.
#[derive(Default)]
struct Receiving(Mutex<Receiver>);

/// The writer's own texts, which change one at a time. Their lock isn't the one above, because
/// the last frame of a long print can hold that for seconds, and a save must not wait for it.
#[derive(Default)]
struct Changing(Mutex<Option<Writing>>);

/// What a frame did, for the app to say. The text comes back only once it's stored.
#[derive(Serialize)]
#[serde(tag = "state", rename_all = "snake_case")]
enum Frame {
    Ignored,
    Receiving {
        resolved: usize,
        total: usize,
    },
    Stored {
        library_changed: bool,
        digest: String,
        name: String,
        selection: bool,
        bytes: usize,
        /// It came sealed to this phone's key. Otherwise a camera alone could have read it.
        sealed: bool,
        /// To read at once. A run's texts wait in the library, so `run` comes instead.
        text: Option<String>,
        run: Option<RunProgress>,
    },
}

/// Says only what the writer can act on, and never holds any of the text. A storage error
/// may follow a successful write of the text if saving its name or run progress failed.
#[derive(Debug, thiserror::Error, Serialize)]
#[serde(rename_all = "snake_case")]
enum ReceiveError {
    #[error("the frames did not make a whole text")]
    Damaged,
    #[error("the print is in a format this app doesn't know")]
    Version,
    #[error("the text is too long")]
    TooLong,
    #[error("the text could not be stored")]
    NotStored,
    #[error("the print is sealed to another key")]
    OtherKey,
}

impl From<Refusal> for ReceiveError {
    fn from(refusal: Refusal) -> Self {
        match refusal {
            Refusal::Damaged => Self::Damaged,
            Refusal::Version => Self::Version,
            Refusal::TooLong => Self::TooLong,
            Refusal::OtherKey => Self::OtherKey,
        }
    }
}

/// Reading the library failed: the words may still be there, but they can't be shown.
#[derive(Debug, thiserror::Error, Serialize)]
#[serde(rename_all = "snake_case")]
enum LibraryError {
    #[error("no such text")]
    Missing,
    #[error("the library could not be read or written")]
    Unavailable,
}

/// A text as it's about to be read.
#[derive(Serialize)]
struct Opened {
    text: String,
    bytes: usize,
    /// The bytes on the disk still hash to the digest they arrived under. Worked out
    /// here at every opening, so *Exact* is never remembered from an earlier time.
    exact: bool,
}

fn root(app: &AppHandle) -> Result<PathBuf, LibraryError> {
    app.path()
        .app_data_dir()
        .map_err(|_| LibraryError::Unavailable)
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |since| u64::try_from(since.as_millis()).unwrap_or(0))
}

/// Reuse valid UTF-8 bytes for display. Replacement characters affect only
/// the display copy of invalid input, after storage and verification.
fn display_text(bytes: Vec<u8>) -> String {
    String::from_utf8(bytes)
        .unwrap_or_else(|invalid| String::from_utf8_lossy(invalid.as_bytes()).into_owned())
}

#[test]
fn displays_exact_utf8_and_replaces_invalid_sequences() {
    let text = "بِسْمِ اللَّهِ\r\n";
    assert_eq!(display_text(text.as_bytes().to_vec()), text);
    assert_eq!(display_text(vec![b'a', 0xff, b'b']), "a�b");
}

fn receive(
    receiving: &Mutex<Receiver>,
    root: Result<PathBuf, LibraryError>,
    text: &str,
) -> Result<Frame, ReceiveError> {
    let mut receiver = receiving.lock().unwrap_or_else(PoisonError::into_inner);
    // Without its key a sealed print is refused, so this tries again on the next frame.
    if !receiver.has_secret()
        && let Ok(root) = &root
        && let Ok(secret) = key::load_or_create(root)
    {
        receiver.set_secret(secret);
    }
    Ok(match receiver.receive(text)? {
        Step::Ignored => Frame::Ignored,
        Step::Receiving { resolved, total } => Frame::Receiving { resolved, total },
        Step::Complete(received) => {
            let received = *received;
            let root = root.map_err(|_| ReceiveError::NotStored)?;
            let library = Library::new(&root);
            let now = now_ms();
            let about = About {
                name: received.name,
                selection: received.selection,
                received_ms: now,
            };
            let library_changed = library
                .keep(&received.digest, &received.bytes, &about)
                .map_err(|_| ReceiveError::NotStored)?;
            let run = received
                .place
                .map(|place| {
                    library.run_arrived(&place.run, place.index, place.count, &received.digest, now)
                })
                .transpose()
                .map_err(|_| ReceiveError::NotStored)?;
            Frame::Stored {
                library_changed,
                digest: store::hex(&received.digest),
                bytes: received.bytes.len(),
                text: run.is_none().then(|| display_text(received.bytes)),
                run,
                sealed: received.sealed,
                name: about.name,
                selection: about.selection,
            }
        }
    })
}

/// One QR code's text, from the camera in time (mobile/PLAN.md, M2) and until then from
/// the debug hook in src/mobile. Inflating and storing take a moment, so it runs off the
/// async runtime.
#[tauri::command]
async fn receive_frame(app: AppHandle, text: String) -> Result<Frame, ReceiveError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state: State<'_, Receiving> = app.state();
        receive(&state.0, root(&app), &text)
    })
    .await
    .map_err(|_| ReceiveError::NotStored)?
}

fn listed(app: &AppHandle) -> Result<Vec<Document>, LibraryError> {
    let state: State<'_, Receiving> = app.state();
    let _writers = state.0.lock().unwrap_or_else(PoisonError::into_inner);
    Library::new(&root(app)?)
        .list()
        .map_err(|_| LibraryError::Unavailable)
}

#[tauri::command]
async fn documents(app: AppHandle) -> Result<Vec<Document>, LibraryError> {
    tauri::async_runtime::spawn_blocking(move || listed(&app))
        .await
        .map_err(|_| LibraryError::Unavailable)?
}

#[tauri::command]
async fn document_open(app: AppHandle, id: String) -> Result<Opened, LibraryError> {
    tauri::async_runtime::spawn_blocking(move || {
        let bytes = Library::new(&root(&app)?)
            .read(&id)
            .map_err(|_| LibraryError::Unavailable)?
            .ok_or(LibraryError::Missing)?;
        Ok(Opened {
            exact: store::hex(&digest(&bytes)) == id,
            bytes: bytes.len(),
            text: display_text(bytes),
        })
    })
    .await
    .map_err(|_| LibraryError::Unavailable)?
}

/// Shows the phone's own list of apps for a copy of this text (ADR-0028). A name is only what
/// the copy is called there, and `words` are what a message says of it, if it can be one.
fn hand_over(
    app: &AppHandle,
    name: &str,
    bytes: &[u8],
    words: Option<&str>,
) -> Result<(), SaveError> {
    let cache = app
        .path()
        .app_cache_dir()
        .map_err(|_| SaveError::Unavailable)?;
    let copy = share::copy(&cache, name, bytes, now_ms()).map_err(|e| SaveError::from_io(&e))?;
    share::offer(app, &copy, words)
}

/// A received text for another app, as it is on the disk. `name` is what the page calls it: the
/// text is found by its digest.
#[tauri::command]
async fn document_share(
    app: AppHandle,
    id: String,
    name: String,
    selection: bool,
    words: Option<String>,
) -> Result<(), SaveError> {
    tauri::async_runtime::spawn_blocking(move || {
        let root = root(&app).map_err(|_| SaveError::Unavailable)?;
        let bytes = Library::new(&root)
            .read(&id)
            .map_err(|e| SaveError::from_io(&e))?
            .ok_or(SaveError::Removed)?;
        let file = name.rsplit('/').next().unwrap_or_default();
        let part = if selection { "Part of " } else { "" };
        hand_over(&app, &format!("{part}{file}"), &bytes, words.as_deref())
    })
    .await
    .map_err(|_| SaveError::Unavailable)?
}

/// Whether the phone opened the link (links.rs).
#[tauri::command]
async fn link_open(app: AppHandle, address: String) -> bool {
    tauri::async_runtime::spawn_blocking(move || links::open(&app, &address))
        .await
        .unwrap_or(false)
}

/// The texts that have all of these words in them, by ID or digest, and where. The files are read
/// without waiting for a writer, because each is always the old one or the new one, and whole.
#[tauri::command]
async fn search_texts(
    app: AppHandle,
    query: String,
) -> Result<BTreeMap<String, search::Found>, LibraryError> {
    tauri::async_runtime::spawn_blocking(move || {
        search::texts(&root(&app)?, &listed(&app)?, &query).map_err(|_| LibraryError::Unavailable)
    })
    .await
    .map_err(|_| LibraryError::Unavailable)?
}

/// What the writer types into the stick, and the words both sides then show.
#[derive(Serialize)]
struct PairingKey {
    key: String,
    words: String,
}

#[tauri::command]
async fn phone_key(app: AppHandle) -> Result<PairingKey, LibraryError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state: State<'_, Receiving> = app.state();
        // Held so that two first uses can't each make a key.
        let _writers = state.0.lock().unwrap_or_else(PoisonError::into_inner);
        let secret = key::load_or_create(&root(&app)?).map_err(|_| LibraryError::Unavailable)?;
        Ok(PairingKey {
            key: secret.public().grouped(),
            words: secret.public().check_words(),
        })
    })
    .await
    .map_err(|_| LibraryError::Unavailable)?
}

/// The run that last gained a text, so a long scan can pick up after a restart.
#[tauri::command]
async fn run_latest(app: AppHandle) -> Result<Option<RunProgress>, LibraryError> {
    tauri::async_runtime::spawn_blocking(move || Ok(Library::new(&root(&app)?).latest_run()))
        .await
        .map_err(|_| LibraryError::Unavailable)?
}

/// Runs on the writer's own texts, off the async runtime, with no other change under way.
async fn with_writing<T: Send + 'static>(
    app: AppHandle,
    work: impl FnOnce(&mut Writing, u64) -> Result<T, SaveError> + Send + 'static,
) -> Result<T, SaveError> {
    tauri::async_runtime::spawn_blocking(move || {
        let state: State<'_, Changing> = app.state();
        let mut alone = state.0.lock().unwrap_or_else(PoisonError::into_inner);
        let writing = match alone.as_mut() {
            Some(writing) => writing,
            None => {
                let root = root(&app).map_err(|_| SaveError::Unavailable)?;
                alone.insert(Writing::new(&root))
            }
        };
        work(writing, now_ms())
    })
    .await
    .map_err(|_| SaveError::Unavailable)?
}

/// The page asks at every start and whenever the contents open, so what has had its time goes here.
#[tauri::command]
async fn writing_list(app: AppHandle) -> Result<Listing, SaveError> {
    let cache = app.path().app_cache_dir();
    with_writing(app, |writing, now| {
        if let Ok(cache) = cache {
            share::sweep(&cache, now);
        }
        writing.list(now).map_err(|e| SaveError::from_io(&e))
    })
    .await
}

#[tauri::command]
async fn writing_open(app: AppHandle, id: String) -> Result<writing::Opened, SaveError> {
    with_writing(app, move |writing, _| writing.open(&id)).await
}

/// What the page shows of a text that was just saved.
#[derive(Serialize)]
struct Saved {
    id: String,
    title: Option<String>,
}

/// The first save of a new text gives it its ID, and puts it in the folder it was begun in.
/// Until then a new text is only a page, so one that is never written in leaves nothing behind.
#[tauri::command]
async fn writing_save(
    app: AppHandle,
    id: Option<String>,
    text: String,
    folder: Option<String>,
) -> Result<Saved, SaveError> {
    with_writing(app, move |writing, now| {
        let id = match id {
            Some(id) => writing.save(&id, &text).map(|()| id),
            None => writing.create(&text, folder.as_deref(), now),
        }?;
        let title = writing::title_of(&text);
        Ok(Saved { id, title })
    })
    .await
}

/// Answers with the folder's name as it's kept, or with none if the text is in no folder now.
#[tauri::command]
async fn writing_file(
    app: AppHandle,
    id: String,
    folder: Option<String>,
) -> Result<Option<String>, SaveError> {
    with_writing(app, move |writing, _| writing.file(&id, folder.as_deref())).await
}

/// A folder that nothing is in yet. Answers with what it's called, or with none if nothing in the
/// name can be seen.
#[tauri::command]
async fn folder_add(app: AppHandle, name: String) -> Result<Option<String>, SaveError> {
    with_writing(app, move |writing, _| writing.add_folder(&name)).await
}

/// Answers with what it's called now.
#[tauri::command]
async fn folder_rename(app: AppHandle, name: String, to: String) -> Result<String, SaveError> {
    with_writing(app, move |writing, _| writing.rename_folder(&name, &to)).await
}

/// Its texts stay, in no folder.
#[tauri::command]
async fn folder_delete(app: AppHandle, name: String) -> Result<(), SaveError> {
    with_writing(app, move |writing, _| writing.delete_folder(&name)).await
}

#[tauri::command]
async fn folder_restore(app: AppHandle, name: String) -> Result<(), SaveError> {
    with_writing(app, move |writing, _| writing.restore_folder(&name)).await
}

/// A received text as one of the writer's own. `name` is only what the copy is said to be
/// of: the text is found by its digest.
#[tauri::command]
async fn writing_copy(
    app: AppHandle,
    digest: String,
    name: Option<String>,
) -> Result<writing::Opened, SaveError> {
    let library = root(&app).map_err(|_| SaveError::Unavailable)?;
    with_writing(app, move |writing, now| {
        let bytes = Library::new(&library)
            .read(&digest)
            .map_err(|e| SaveError::from_io(&e))?
            .ok_or(SaveError::Removed)?;
        let id = writing.copy(&bytes, &Origin { name, digest }, now)?;
        writing.open(&id)
    })
    .await
}

/// One of the writer's own texts for another app, as it is on the disk.
#[tauri::command]
async fn writing_share(app: AppHandle, id: String, words: Option<String>) -> Result<(), SaveError> {
    let (title, bytes) = with_writing(app.clone(), move |writing, _| writing.read(&id)).await?;
    tauri::async_runtime::spawn_blocking(move || {
        hand_over(&app, &title.unwrap_or_default(), &bytes, words.as_deref())
    })
    .await
    .map_err(|_| SaveError::Unavailable)?
}

#[tauri::command]
async fn writing_remove(app: AppHandle, id: String) -> Result<(), SaveError> {
    with_writing(app, move |writing, now| writing.remove(&id, now)).await
}

/// Answers with the text's ID, which is a new one if another text has taken its own.
#[tauri::command]
async fn writing_restore(app: AppHandle, id: String, removed_ms: u64) -> Result<String, SaveError> {
    with_writing(app, move |writing, _| writing.restore(&id, removed_ms)).await
}

#[tauri::command]
fn place_get(app: AppHandle) -> Result<Option<Place>, LibraryError> {
    Ok(place::load(&root(&app)?))
}

#[tauri::command]
fn place_set(app: AppHandle, place: Place) -> Result<(), LibraryError> {
    place::save(&root(&app)?, &place).map_err(|_| LibraryError::Unavailable)
}

#[tauri::command]
fn settings_get(app: AppHandle) -> Result<Settings, LibraryError> {
    Ok(settings::load(&root(&app)?))
}

#[tauri::command]
fn settings_set(app: AppHandle, settings: Settings) -> Result<(), LibraryError> {
    settings::save(&root(&app)?, &settings).map_err(|_| LibraryError::Unavailable)
}

/// This and the next wait for the phone's main thread, so they keep off it.
#[tauri::command]
async fn phone_touch(app: AppHandle, touch: Touch) {
    tauri::async_runtime::spawn_blocking(move || phone::touch(&app, touch));
}

/// Answers when it's done, because the page asks for one at a time.
#[tauri::command]
async fn phone_clock(app: AppHandle, shown: bool) {
    let _ = tauri::async_runtime::spawn_blocking(move || phone::clock(&app, shown)).await;
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "android")]
    let builder = builder.plugin(phone::android::plugin());
    #[cfg(target_os = "ios")]
    let builder = builder.setup(|app| {
        phone::hear_clock(app.handle());
        Ok(())
    });
    builder
        .manage(Receiving::default())
        .manage(Changing::default())
        .invoke_handler(tauri::generate_handler![
            receive_frame,
            documents,
            document_open,
            document_share,
            link_open,
            search_texts,
            run_latest,
            phone_key,
            writing_list,
            writing_open,
            writing_save,
            writing_file,
            writing_copy,
            writing_share,
            writing_remove,
            writing_restore,
            folder_add,
            folder_rename,
            folder_delete,
            folder_restore,
            place_get,
            place_set,
            settings_get,
            settings_set,
            phone_touch,
            phone_clock
        ])
        .run(tauri::generate_context!())
        .unwrap_or_else(|error| panic!("the app could not start: {error}"));
}
