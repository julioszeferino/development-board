# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.1.0] — 2026-05-02

### Added

- 5-column Kanban board (Backlog, To Do, In Progress, Done, Blocked)
- Drag-and-drop card movement via `@dnd-kit/core`
- Task files as Markdown + YAML frontmatter (`gray-matter`)
- 3-layer validation: Schema → Business Rules → State Transition
- Fibonacci story points type-enforced at TypeScript level (1/2/3/5/8/13)
- Energy level badges (Low / Medium / High)
- Task hierarchy with pending-child guard on Done transitions
- Zustand + immer reactive store with optimistic updates
- VaultWatcher with 300 ms debounce for live file sync
- ArchiveService — physical file move to `archive/YYYY/MM/`
- Quick Capture command (Command Palette → Backlog)
- Multi-field FilterBar (context, status, priority, type, tag, full-text)
- TaskModal for create and edit with Markdown body, comments, children checklist
- ReportService — Mermaid kanban snapshot
- Settings tab (sandbox folder, archive folder, defaults)
- CSS with Obsidian CSS variables for dark/light theme compatibility
- 66 unit tests across all modules

### Fixed

- Android/mobile startup race in watcher bootstrap that could leave the board empty after reopening even with existing files in `tasks/`
- Startup flow now initializes the watcher deterministically on layout-ready so mobile indexing retries can recover synced tasks
- Sequential task ID collision risk across unsynced devices by switching new task creation to random collision-resistant IDs
