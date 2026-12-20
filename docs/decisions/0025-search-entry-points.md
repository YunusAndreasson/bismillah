# 0025 — Direct access to Search and file creation

- **Status** Accepted
- **Date** 2026-12-20
- **Supersedes in part** [0018](0018-one-palette.md) and [0020](0020-search-refined.md) on the status line, empty lists and hints.

## Context

The writer wanted to see the available scopes before opening Search, locate the current file, switch back quickly and use a failed search to name a new file.

## Decision

Search, Files, Commands and Settings open the same palette from the status line. More holds the scopes that do not fit. Shortcuts appear on hover or focus.

Search opens with New file…, Current, Recent and All files. Enter selects the previous file when available, otherwise New file…. Files lists each path once. Exact command names and aliases lead incidental file matches. A scoped field already names its scope, so a short placeholder suffices.

An unmatched name in Search or Files can prefill the native New file dialog. Only an existing, unambiguous library folder can supply a folder prefix. Rust checks the suggested leaf separately from the destination. The writer confirms the path in the dialog.

## Consequences

The editor keeps one document open. Current returns focus without reloading. The existing document switch, cancellation and exclusive creation safeguards apply. Settings retains its immediate-change guidance and errors.
