// src/obsidian-board-design/main.ts

import React from 'react';
import ReactDOM from 'react-dom/client';
import { Buffer as BufferPolyfill } from 'buffer';
import { Plugin, ItemView, WorkspaceLeaf, Notice, TFile } from 'obsidian';
import {
  DndContext,
  DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import type { Task, TaskStatus } from './types/task';
import { DevBoardSettings, DEFAULT_SETTINGS } from './types/settings';
import { DevBoardSettingsTab } from './settings/SettingsTab';
import { VaultWatcher } from './services/vaultWatcher';
import { ArchiveService } from './services/archiveService';
import { appendDiagnosticLog } from './services/diagnosticLog';
import { generateId, taskFileName } from './services/idGenerator';
import { serializeTask } from './services/taskSerializer';
import { generateKanbanSnapshot } from './services/reportService';
import { useBoardStore } from './store/boardStore';
import { BoardView } from './components/BoardView';
import { QuickCaptureModal } from './components/QuickCapture';

export const VIEW_TYPE_BOARD = 'dev-board-view';

// Mobile WebView runtimes may not expose Node's global Buffer, but gray-matter
// and downstream YAML/frontmatter utilities rely on it.
const globalWithBuffer = globalThis as unknown as { Buffer?: unknown };
if (typeof globalWithBuffer.Buffer === 'undefined') {
  globalWithBuffer.Buffer = BufferPolyfill;
  appendDiagnosticLog('Main', 'Installed Buffer polyfill');
}

// ── Board Leaf View ──────────────────────────────────────────────────────────

class DevBoardView extends ItemView {
  private plugin: DevBoardPlugin;
  private reactRoot: ReactDOM.Root | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: DevBoardPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE_BOARD;
  }

  getDisplayText(): string {
    return 'Development Board';
  }

  getIcon(): string {
    return 'kanban';
  }

  async onOpen(): Promise<void> {
    const { contentEl } = this;
    contentEl.empty();

    const mountEl = contentEl.createDiv({ cls: 'dev-board-mount' });
    try {
      this.reactRoot = ReactDOM.createRoot(mountEl);
      this.renderBoard();
    } catch (err) {
      new Notice(`Development Board failed to load: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private renderBoard(): void {
    if (!this.reactRoot) return;

    const handleMoveTask = (id: string, newStatus: TaskStatus) => {
      const result = useBoardStore.getState().moveTask(id, newStatus);
      if (!result.success) {
        new Notice(`⚠️ ${result.error ?? 'Cannot move task'}`);
        return;
      }
      // Write back to vault
      void this.plugin.writeTaskToVault(id);
    };

    const handleOpenTask = (id: string) => {
      useBoardStore.getState().openModal(id);
    };

    const handleCreateTask = () => {
      useBoardStore.getState().openModal(null);
    };

    const handleSaveNewTask = async (partial: Partial<Task>): Promise<void> => {
      await this.plugin.createTaskFromModal(partial);
    };

    const handleArchiveTask = (id: string) => {
      void this.plugin.archiveService.archive(id).catch((err: unknown) => {
        new Notice(`Archive failed: ${err instanceof Error ? err.message : String(err)}`);
      });
    };

    const handleCopyReport = () => {
      const tasks = useBoardStore.getState().tasks;
      const report = generateKanbanSnapshot(tasks);
      void navigator.clipboard.writeText(report).then(() => {
        new Notice('Mermaid report copied to clipboard!');
      }).catch(() => {
        new Notice('⚠️ Could not copy to clipboard — check browser permissions.');
      });
    };

    // Top-level error boundary: catches errors from DndContext and all descendants
    class RootErrorBoundary extends React.Component<
      { children: React.ReactNode },
      { error: string | null }
    > {
      constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(err: unknown) {
        return { error: err instanceof Error ? err.message : String(err) };
      }
      componentDidCatch(err: unknown) {
        new Notice(`Board render error: ${err instanceof Error ? err.message : String(err)}`);
      }
      render() {
        if (this.state.error) {
          return React.createElement(
            'div',
            { style: { padding: '1rem', color: 'var(--color-red, #dc3545)' } },
            React.createElement('strong', null, '⚠ Development Board Error'),
            React.createElement('p', { style: { fontFamily: 'monospace', fontSize: '0.85em' } }, this.state.error),
            React.createElement(
              'button',
              { onClick: () => this.setState({ error: null }) },
              'Retry',
            ),
          );
        }
        return this.props.children;
      }
    }

    const BoardWithDnd = () => {
      const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
      );

      const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) return;
        handleMoveTask(active.id as string, over.id as TaskStatus);
      };

      return React.createElement(
        DndContext,
        { sensors, collisionDetection: closestCorners, onDragEnd: handleDragEnd },
        React.createElement(BoardView, {
          onMoveTask: handleMoveTask,
          onOpenTask: handleOpenTask,
          onCreateTask: handleCreateTask,
          onSaveNewTask: handleSaveNewTask,
          onArchiveTask: handleArchiveTask,
          onCopyReport: handleCopyReport,
        }),
      );
    };

    this.reactRoot.render(
      React.createElement(RootErrorBoundary, null, React.createElement(BoardWithDnd)),
    );
  }

  async onClose(): Promise<void> {
    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }
    this.contentEl.empty();
  }
}

// ── Plugin ───────────────────────────────────────────────────────────────────

export default class DevBoardPlugin extends Plugin {
  settings: DevBoardSettings = DEFAULT_SETTINGS;
  vaultWatcher!: VaultWatcher;
  archiveService!: ArchiveService;

  async onload(): Promise<void> {
    await this.loadSettings();
    appendDiagnosticLog('Main', 'Plugin onload started', {
      sandboxFolder: this.settings.sandboxFolder,
      archiveFolder: this.settings.archiveFolder,
    });

    this.vaultWatcher = new VaultWatcher(this.app, this.settings);
    this.archiveService = new ArchiveService(this.app, this.settings);

    // Sync display settings into store
    useBoardStore.getState().setDisplaySettings({
      showStoryPoints: this.settings.showStoryPoints,
      showEnergyLevel: this.settings.showEnergyLevel,
    });

    this.registerView(VIEW_TYPE_BOARD, (leaf) => new DevBoardView(leaf, this));

    this.addRibbonIcon('kanban', 'Open Development Board', () => {
      void this.activateBoardView();
    });

    this.addCommand({
      id: 'open-board',
      name: 'Open Development Board',
      callback: () => void this.activateBoardView(),
    });

    this.addCommand({
      id: 'quick-capture',
      name: 'Quick capture task to Backlog',
      callback: () => {
        new QuickCaptureModal(this.app, (title, description) => {
          void this.createQuickTask(title, description);
        }).open();
      },
    });

    this.addSettingTab(new DevBoardSettingsTab(this.app, this));

    // Start watcher as soon as layout is ready. Mobile timing differences can
    // cause metadata events to fire before listeners are attached; VaultWatcher
    // already handles delayed indexing with mobile retries/resolved reloads.
    this.app.workspace.onLayoutReady(() => {
      appendDiagnosticLog('Main', 'workspace.onLayoutReady fired');
      void this.ensureFoldersExist().then(() => this.vaultWatcher.start());
    });
  }

  async onunload(): Promise<void> {
    appendDiagnosticLog('Main', 'Plugin onunload called');
    this.vaultWatcher.stop();
  }

  private async ensureFoldersExist(): Promise<void> {
    const { sandboxFolder, archiveFolder } = this.settings;
    if (!this.app.vault.getAbstractFileByPath(sandboxFolder)) {
      await this.app.vault.createFolder(sandboxFolder);
    }
    if (!this.app.vault.getAbstractFileByPath(archiveFolder)) {
      await this.app.vault.createFolder(archiveFolder);
    }
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.vaultWatcher?.updateSettings(this.settings);
    this.archiveService?.updateSettings(this.settings);
    useBoardStore.getState().setDisplaySettings({
      showStoryPoints: this.settings.showStoryPoints,
      showEnergyLevel: this.settings.showEnergyLevel,
    });
  }

  private async activateBoardView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_BOARD);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = this.app.workspace.getLeaf(true);
    await leaf.setViewState({ type: VIEW_TYPE_BOARD, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  async writeTaskToVault(taskId: string): Promise<void> {
    const task = useBoardStore.getState().tasks.find((t) => t.id === taskId);
    if (!task) return;
    const file = this.app.vault.getAbstractFileByPath(task.filePath);
    if (file instanceof TFile) {
      await this.app.vault.modify(file, serializeTask(task));
    }
  }

  async createTaskFromModal(partial: Partial<Task>): Promise<void> {
    const store = useBoardStore.getState();
    const id = generateId(store.tasks.map((t) => t.id));
    const now = new Date().toISOString().split('T')[0];
    const task: Task = {
      id,
      title: partial.title?.trim() || 'Untitled',
      status: 'Backlog',
      blocked: false,
      type: partial.type ?? this.settings.defaultType,
      priority: partial.priority ?? this.settings.defaultPriority,
      context: partial.context ?? this.settings.defaultContext,
      tags: partial.tags ?? [],
      storyPoints: partial.storyPoints ?? null,
      energyLevel: partial.energyLevel ?? null,
      createdAt: now,
      updatedAt: now,
      dueDate: partial.dueDate ?? null,
      inProgressSince: null,
      parentId: null,
      childIds: [],
      comments: [],
      bodyMarkdown: partial.bodyMarkdown ?? '',
      archived: false,
      archivedAt: null,
      filePath: '',
    };

    const fileName = taskFileName(id, task.title);
    const filePath = `${this.settings.sandboxFolder}/${fileName}`;
    task.filePath = filePath;

    // Ensure sandbox folder exists
    const folder = this.app.vault.getAbstractFileByPath(this.settings.sandboxFolder);
    if (!folder) {
      await this.app.vault.createFolder(this.settings.sandboxFolder);
    }

    // Register path before writing so loadAll() won't drop the optimistic store
    // task if the file isn't indexed by vault.getFiles() yet (mobile timing issue).
    this.vaultWatcher.notifyFileCreated(filePath);
    await this.app.vault.create(filePath, serializeTask(task));
    store.createTask(task);
    new Notice(`Created ${id}: ${task.title}`);
  }

  async createQuickTask(title: string, description = ''): Promise<void> {
    const store = useBoardStore.getState();
    const id = generateId(store.tasks.map((t) => t.id));
    const now = new Date().toISOString().split('T')[0];
    const task: Task = {
      id,
      title,
      status: 'Backlog',
      blocked: false,
      type: this.settings.defaultType,
      priority: this.settings.defaultPriority,
      context: this.settings.defaultContext,
      tags: [],
      storyPoints: null,
      energyLevel: null,
      createdAt: now,
      updatedAt: now,
      dueDate: null,
      inProgressSince: null,
      parentId: null,
      childIds: [],
      comments: [],
      bodyMarkdown: description,
      archived: false,
      archivedAt: null,
      filePath: '',
    };

    const fileName = taskFileName(id, title);
    const filePath = `${this.settings.sandboxFolder}/${fileName}`;
    task.filePath = filePath;

    // Ensure sandbox folder exists
    const folder = this.app.vault.getAbstractFileByPath(this.settings.sandboxFolder);
    if (!folder) {
      await this.app.vault.createFolder(this.settings.sandboxFolder);
    }

    // Register path before writing so loadAll() won't drop the optimistic store
    // task if the file isn't indexed by vault.getFiles() yet (mobile timing issue).
    this.vaultWatcher.notifyFileCreated(filePath);
    await this.app.vault.create(filePath, serializeTask(task));
    store.createTask(task);
    new Notice(`Created ${id}: ${title}`);
  }
}
