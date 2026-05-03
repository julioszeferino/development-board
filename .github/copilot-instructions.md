# Obsidian Development Board

## Project Context

A **Markdown-backed Kanban development board** plugin for Obsidian (v0.1.0). Tasks are stored as plain `.md` files with YAML frontmatter inside the vault — no external database, no sync service. The board provides a 5-column Kanban view with drag-and-drop, filtering, archiving, and Mermaid report generation. Fully integrated with the Obsidian workspace as a native `ItemView`.

---

## Architecture Overview

```text
Obsidian Vault (tasks/*.md)
       │
       ▼
VaultWatcher (file events + mobile retries + diagnostics)
       │
       ▼
TaskParser ──gray-matter──► TaskFrontmatter
       │
       ▼
3-Layer Validation
  L1: validateSchema      (type/enum enforcement)
  L2: validateBusinessRules  (domain logic, dates, refs)
  L3: validateStateTransition (state machine, children guard)
       │
       ▼
Zustand + immer Store (BoardState)
       │
       ▼
React UI (ItemView)
  BoardView → [Column × 5] → [TaskCard (draggable)]
           → FilterBar
           → TaskModal (create/edit)
                                    → Toolbar (New Task, Copy Mermaid, Diagnostics)
       │
       ▼
Plugin.writeTaskToVault → TaskSerializer → vault.modify()
```

| Stage | Technology | Purpose |
|-------|-----------|---------|
| UI Framework | React 18.3.1 | Component rendering inside ItemView |
| State | Zustand 5.0.3 + immer 10.1.1 | Reactive store with safe mutations |
| Drag & Drop | @dnd-kit/core 6.3.1 + @dnd-kit/sortable 8.0.0 | Kanban drag between columns |
| Frontmatter | gray-matter 4.0.3 | YAML parse/stringify for task files |
| Runtime Polyfills | buffer | Provides Buffer on mobile runtimes |
| Language | TypeScript 5.7.2 (strict) | Type-safe development, zero `any` |
| Build | esbuild 0.24.0 | Single-file bundle → `main.js` |
| Tests | Jest 29.7.0 + ts-jest 29.2.5 | Unit tests across 7 suites |
| Host API | Obsidian (latest) | Vault I/O, Plugin, ItemView, Modal |

---

## Project Structure

```text
obsidian-development-board/
├── src/
│   └── obsidian-board-design/
│       ├── main.ts                     # Plugin entry: DevBoardPlugin + DevBoardView
│       ├── types/
│       │   ├── task.ts                 # Task, TaskStatus, Priority, StoryPoints (Fibonacci union)
│       │   ├── frontmatter.ts          # TaskFrontmatter (snake_case YAML contract)
│       │   ├── validation.ts           # ValidationError, ValidationResult, ParseError
│       │   └── settings.ts             # DevBoardSettings + DEFAULT_SETTINGS
│       ├── store/
│       │   ├── boardStore.ts           # Zustand store: loadTasks, moveTask, filters, modal
│       │   └── types.ts                # FilterState, BoardState, DEFAULT_FILTER_STATE
│       ├── services/
│       │   ├── taskParser.ts           # Markdown → Task (gray-matter + 3-layer validation)
│       │   ├── taskSerializer.ts       # Task → frontmatter YAML + body
│       │   ├── idGenerator.ts          # Random collision-resistant IDs + safe file names
│       │   ├── vaultWatcher.ts         # File events + mobile retries + diagnostics
│       │   ├── diagnosticLog.ts        # In-memory runtime diagnostics buffer for UI
│       │   ├── archiveService.ts       # Move/restore tasks → archive/YYYY/MM/
│       │   └── reportService.ts        # Mermaid kanban snapshot generation
│       ├── validation/
│       │   ├── validateSchema.ts       # Layer 1: type/enum/required field checks
│       │   ├── validateBusinessRules.ts # Layer 2: dates, parent refs, flag alignment
│       │   └── validateStateTransition.ts # Layer 3: state machine + children guard
│       ├── components/
│       │   ├── BoardView.tsx           # Root Kanban + ErrorBoundary + toolbar
│       │   ├── Column.tsx              # Dropzone column (useDroppable)
│       │   ├── TaskCard.tsx            # Draggable card (useDraggable) + metadata badges
│       │   ├── TaskModal.tsx           # Create/edit modal with focus trap
│       │   ├── FilterBar.tsx           # Context/Status/Priority/Type/Search filters
│       │   └── QuickCapture.tsx        # Obsidian Modal: title + description (both required)
│       └── settings/
│           └── SettingsTab.tsx         # PluginSettingTab UI
├── __tests__/
│   ├── validateSchema.test.ts
│   ├── validateBusinessRules.test.ts
│   ├── validateStateTransition.test.ts
│   ├── taskParser.test.ts
│   ├── idGenerator.test.ts
│   ├── boardStore.test.ts
│   └── reportService.test.ts
├── __mocks__/
│   └── obsidian.ts                     # Jest mock for Obsidian API
├── .github/
│   ├── copilot-instructions.md
│   ├── agents/
│   │   ├── ai-ml/
│   │   ├── code-quality/
│   │   ├── communication/
│   │   ├── dev/
│   │   ├── domain/
│   │   └── exploration/
│   ├── prompts/
│   ├── dev/
│   │   ├── tasks/                      # PROMPT_*.md dev loop tasks
│   │   ├── progress/                   # PROGRESS_*.md tracking files
│   │   ├── logs/
│   │   ├── examples/
│   │   └── templates/
│   └── kb/
│       ├── nodejs/
│       ├── obsidian-plugin/
│       ├── pydantic/
│       ├── python/
│       └── react/
├── design/
│   ├── obsidian-development-board-design.md
│   └── obsidian-development-board-requirements.md
├── esbuild.config.mjs                  # Build: `production` arg → single build; default → watch
├── jest.config.js
├── tsconfig.json
├── manifest.json
├── styles.css
├── main.js                             # Built output (do not edit)
├── README.md
└── CHANGELOG.md
```

---

## Agent Usage Guidelines

### Available Agents by Category

| Category | Agents | Use When |
|----------|--------|----------|
| **AI/ML** | ai-data-engineer, ai-prompt-specialist, genai-architect, llm-specialist | AI pipelines, prompt engineering, GenAI architecture |
| **Code Quality** | code-cleaner, code-documenter, code-reviewer, python-developer, shell-script-specialist | Code reviews, documentation, refactoring, shell scripts |
| **Communication** | meeting-analyst, notes-analyst, the-planner | Meeting notes, session notes, planning |
| **Dev** | dev-loop-executor, prompt-crafter | AFK implementation runs, crafting dev prompts |
| **Domain** | aide-slide-builder/fixer/planner/reviewer, claude-to-copilot-*, crewai-specialist, sql-query-reviewer | Specialized domain tasks |
| **Exploration** | codebase-explorer, kb-architect | Full codebase analysis, KB structure management |

### Dev Loop Workflow

```text
1. Craft prompt → /dev.prompt.md or prompt-crafter agent
2. Create .github/dev/tasks/PROMPT_*.md
3. Run via dev-loop-executor agent (afk mode)
4. Progress tracked in .github/dev/progress/PROGRESS_*.md
```

---

## Coding Standards

### Language: TypeScript 5.7.2

- **Strict mode**: `"strict": true`, `"strictNullChecks": true` — no `any` types
- **Module resolution**: `"moduleResolution": "bundler"`, `"target": "ES2018"`
- **JSX**: `"jsxFactory": "React.createElement"` — no JSX transform, explicit imports required
- **Paths**: `src/*` → `src/obsidian-board-design/*` in tsconfig

### Testing

- **Framework**: Jest 29 + ts-jest with CommonJS override
- **Mock**: `__mocks__/obsidian.ts` maps the `obsidian` module for Jest
- **Run**: `npm test` (Jest + `--passWithNoTests`)
- **65 tests, 7 suites** — core logic covered; React components not yet tested

### Key Patterns

| Pattern | Location | Notes |
|---------|----------|-------|
| Fibonacci story points as union type | `types/task.ts` | `1\|2\|3\|5\|8\|13\|null` — enforced at compile time |
| 3-layer validation pipeline | `validation/` | Schema → Business Rules → State Transition |
| Zustand + immer | `store/boardStore.ts` | Mutation-style updates, immutable output |
| `useShallow` for derived array selectors | `components/BoardView.tsx` | `useBoardStore(useShallow(selectFilteredTasks))` — prevents infinite re-render when selector returns new array reference |
| `selectFilteredTasks` pure selector | `store/boardStore.ts` | AND-logic filter; excludes archived — must use `useShallow` at call site |
| Optimistic UI updates | `main.ts` + `boardStore.ts` | Store updates immediately; vault write async |
| 300ms debounce in VaultWatcher | `services/vaultWatcher.ts` | Coalesces rapid file events |
| Mobile retry ladder in VaultWatcher | `services/vaultWatcher.ts` | Startup reload retries (3s→6s→12s→24s→48s→90s) for delayed cloud sync |
| Diagnostics panel + log buffer | `components/BoardView.tsx` + `services/diagnosticLog.ts` | In-app runtime logs with copy/clear actions |
| Buffer polyfill bootstrap | `main.ts` | Installs global `Buffer` when runtime does not provide it (mobile safety) |
| `ParseError extends Error` | `types/validation.ts` | Carries `field` metadata for schema failures |
| `fm as unknown as Record<string, unknown>` | `services/taskSerializer.ts` | Required cast for gray-matter's `stringify` |
| `role="listitem"` after spread | `components/TaskCard.tsx` | Prevents TS2783 from `{...attributes}` overwrite |
| `.dev-board-mount` flex sizing | `styles.css` + `main.ts` | `flex: 1; min-height: 0` required — Obsidian root is flex column; without it the mount div collapses to 0px |
| `RootErrorBoundary` in `renderBoard()` | `main.ts` | Catches DndContext + React tree errors; shows inline retry UI via `getDerivedStateFromError` |
| `ensureFoldersExist()` on layout ready | `main.ts` | Creates `tasks/` and `tasks/archive` if missing; called before `vaultWatcher.start()` |

### Obsidian API Conventions

- Use `vault.read/modify/rename/create/createFolder` — never raw `fs`
- Register event handlers via `this.registerEvent()` in `onload()` to ensure cleanup
- `ItemView`: use `ReactDOM.createRoot` in `onOpen`, call `root.unmount()` in `onClose`
- Settings: always call `this.saveData(settings)` via `saveSettings()`
- Folders: create required vault folders in `onLayoutReady` callback, not in `onload` directly
- Push plugin settings into Zustand via `setDisplaySettings()` so React components subscribe reactively

---

## Commands (npm scripts)

| Command | Purpose |
|---------|---------|
| `npm run build` | Single esbuild production bundle → `main.js` |
| `npm run dev` | esbuild watch mode (continuous rebuild) |
| `npm test` | Jest unit tests (65 tests, 7 suites) |
| `npx tsc --noEmit` | Type-check without building |

---

## Prompts

| Prompt | Purpose |
|--------|---------|
| `/sync-context` | Analyze codebase and update `copilot-instructions.md` |
| `/dev` | Start a dev loop (creates PROMPT + delegates to dev-loop-executor) |
| `/memory` | Save session insights to memory |
| `/review` | Code review workflow |
| `/readme-maker` | Generate or update README |
| `/create-kb` | Create a new KB entry |
| `/meeting` | Process meeting notes |
| `/build-slides` | Build presentation slides |
| `/review-slides` | Review presentation slides |

---

## Knowledge Base

Located in `.github/kb/` — domain reference for AI-assisted development.

| Domain | Contents |
|--------|---------|
| `obsidian-plugin/` | Plugin lifecycle, commands/events, settings persistence, manifest, community checklist |
| `nodejs/` | Module systems, async/errors, streams, package.json contract |
| `react/` | Hooks, effects, patterns |
| `python/` | Typing, pyproject, environments, exceptions |
| `pydantic/` | BaseModel, validators, Field API, settings |

---

## Task File Format

Every task is a `.md` file under `tasks/` (configurable). New tasks use random IDs with `TSK-` prefix (non-sequential) to reduce cross-device collision risk. Format:

```markdown
---
id: TSK-7K2M9Q4XAB
title: "My Task"
status: "Backlog"
type: "Task"
priority: "Medium"
context: "Work"
tags: []
story_points: null
energy_level: null
created_at: "2026-05-02"
updated_at: "2026-05-02"
due_date: null
in_progress_since: null
blocked: false
parent: null
children: []
archived: false
archived_at: null
comments: []
---

Task body in Markdown.
```

**State transitions allowed:**

```text
Backlog     → To Do, Blocked
To Do       → In Progress, Backlog, Blocked
In Progress → Done, Blocked, To Do
Blocked     → To Do, In Progress
Done        → Backlog
```

**Constraint**: Cannot move to `Done` if any child task has status ≠ Done.
