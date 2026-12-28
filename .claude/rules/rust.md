---
paths:
  - "src-tauri/**/*.rs"
  - "crates/**/*.rs"
  - "**/Cargo.toml"
---

# Rust conventions

- Every workspace crate opts into `[lints] workspace = true`. Workspace rules flag panic-prone calls, unfinished code and undocumented unsafe blocks; tests may panic in assertions and setup. `bismillah-lint` forbids unsafe code. Verification uses `--locked` so dependency changes are deliberate.
- Return errors as `thiserror` enums, serialised to the frontend as typed errors the UI can explain in plain words (DESIGN.md §14). `unwrap`/`expect` belong in tests or provably infallible spots with a comment, because a panic in the backend can lose a writer's unsaved text.
- `crates/bismillah-lint` stays free of Tauri dependencies, so it can be tested and benchmarked on its own.
- Convert text offsets to UTF-16 code units only in the shared conversion module, with tests covering emoji, combining marks, Arabic diacritics and CRLF.
- Before adding a crate, check that it opens no network connections and fits `deny.toml`'s licence list, then record its job in ARCHITECTURE.md §2.
