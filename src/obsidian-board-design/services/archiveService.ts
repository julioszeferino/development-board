// src/obsidian-board-design/services/archiveService.ts

import type { App, TFile } from 'obsidian';
import { serializeTask } from './taskSerializer';
import { useBoardStore } from '../store/boardStore';
import type { DevBoardSettings } from '../types/settings';

export class ArchiveService {
  private readonly app: App;
  private settings: DevBoardSettings;

  constructor(app: App, settings: DevBoardSettings) {
    this.app = app;
    this.settings = settings;
  }

  updateSettings(settings: DevBoardSettings): void {
    this.settings = settings;
  }

  /**
   * Move a task file to archive/YYYY/MM/ and update its frontmatter.
   */
  async archive(taskId: string): Promise<void> {
    const store = useBoardStore.getState();
    const task = store.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`Task "${taskId}" not found in store`);

    const now = new Date();
    const yyyy = now.getFullYear().toString();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const archivedAt = now.toISOString().split('T')[0];

    // Update task in-memory first (optimistic)
    const updatedTask = {
      ...task,
      archived: true,
      archivedAt,
      status: 'Done' as const,
    };

    const fileName = task.filePath.split('/').pop() ?? `${task.id}.md`;
    const targetPath = `${this.settings.archiveFolder}/${yyyy}/${mm}/${fileName}`;

    // Ensure archive directory exists
    await this.ensureDir(`${this.settings.archiveFolder}/${yyyy}/${mm}`);

    // Write updated content then move
    const file = this.app.vault.getAbstractFileByPath(task.filePath) as TFile | null;
    if (!file) throw new Error(`File not found: ${task.filePath}`);

    const content = serializeTask(updatedTask);
    await this.app.vault.modify(file, content);
    await this.app.vault.rename(file, targetPath);

    // Update store
    store.archiveTask(taskId, archivedAt);
    store.updateTask(taskId, { filePath: targetPath });
  }

  /**
   * Restore an archived task back to the sandbox root.
   */
  async restore(taskId: string): Promise<void> {
    const store = useBoardStore.getState();
    const task = store.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`Task "${taskId}" not found in store`);

    const fileName = task.filePath.split('/').pop() ?? `${task.id}.md`;
    const targetPath = `${this.settings.sandboxFolder}/${fileName}`;

    const file = this.app.vault.getAbstractFileByPath(task.filePath) as TFile | null;
    if (!file) throw new Error(`File not found: ${task.filePath}`);

    const restoredTask = { ...task, archived: false, archivedAt: null };
    const content = serializeTask(restoredTask);
    await this.app.vault.modify(file, content);
    await this.app.vault.rename(file, targetPath);

    store.restoreTask(taskId);
    store.updateTask(taskId, { filePath: targetPath });
  }

  private async ensureDir(path: string): Promise<void> {
    const segments = path.split('/');
    let current = '';
    for (const seg of segments) {
      current = current ? `${current}/${seg}` : seg;
      if (!this.app.vault.getAbstractFileByPath(current)) {
        await this.app.vault.createFolder(current);
      }
    }
  }
}
