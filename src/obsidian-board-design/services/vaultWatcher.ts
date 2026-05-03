// src/obsidian-board-design/services/vaultWatcher.ts

import type { App, TFile, EventRef } from 'obsidian';
import { Platform } from 'obsidian';
import { parseTask } from './taskParser';
import { appendDiagnosticLog } from './diagnosticLog';
import { useBoardStore } from '../store/boardStore';
import type { DevBoardSettings } from '../types/settings';

const DEBOUNCE_MS = 300;
const DEBOUNCE_MS_MOBILE = 1500;

// Delays (ms) for progressive startup retries on mobile.
// Covers scenarios where sync clients deliver files seconds after app open.
const MOBILE_RETRY_DELAYS = [3000, 6000, 12000, 24000, 48000, 90000];

export class VaultWatcher {
  private readonly app: App;
  private settings: DevBoardSettings;
  private eventRefs: EventRef[] = [];
  private metaCacheRefs: EventRef[] = [];
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryAttempt = 0;
  private started = false;
  // Tracks file paths created by the plugin that may not yet be indexed by
  // vault.getFiles() on mobile. Prevents optimistic store tasks from being
  // wiped by the next loadAll() cycle before the file is indexed.
  private pendingCreatedPaths = new Set<string>();

  private log(message: string, details?: Record<string, unknown>): void {
    const prefix = '[DevBoard][VaultWatcher]';
    appendDiagnosticLog('VaultWatcher', message, details);
    if (details) {
      // Keep logs structured so mobile debugging via remote console is easier.
      console.info(prefix, message, details);
      return;
    }
    console.info(prefix, message);
  }

  constructor(app: App, settings: DevBoardSettings) {
    this.app = app;
    this.settings = settings;
  }

  updateSettings(settings: DevBoardSettings): void {
    this.settings = settings;
  }

  /**
   * Notify the watcher that a file was just created by the plugin.
   * Prevents the task from being dropped from the store during the next
   * loadAll() if the file hasn't been indexed by vault.getFiles() yet
   * (common on mobile where indexing lags vault.create() by several seconds).
   */
  notifyFileCreated(filePath: string): void {
    this.pendingCreatedPaths.add(filePath);
    this.log('Registered pending created path', { filePath, pending: this.pendingCreatedPaths.size });
  }

  /**
   * Loads all tasks from the sandbox folder and begins watching for changes.
   * Idempotent — safe to call multiple times (e.g. from metadataCache.resolved).
   */
  async start(): Promise<void> {
    if (this.started) {
      this.log('start() ignored because watcher is already started');
      return;
    }
    this.started = true;
    this.log('Starting watcher', {
      sandboxFolder: this.settings.sandboxFolder,
      archiveFolder: this.settings.archiveFolder,
      isMobile: Platform.isMobile,
    });
    await this.loadAll();
    this.registerEvents();

    // On mobile, sync clients (Nextcloud, iCloud, etc.) may deliver file content
    // AFTER the initial loadAll(). vault events and metadataCache.resolved both
    // depend on Obsidian detecting the changes, which isn't always immediate.
    // As a belt-and-suspenders guarantee, schedule progressive retries so the
    // board eventually shows tasks regardless of which delivery mechanism wins.
    if (Platform.isMobile) {
      const state = useBoardStore.getState();
      // Schedule retries if no tasks loaded OR if files exist but failed to parse
      // (common on Google Drive when content lags behind metadata indexing).
      const hasUnreadableFiles = state.tasks.length === 0;
      if (hasUnreadableFiles) {
        this.log('Initial mobile load returned zero tasks, scheduling startup retries', {
          delaysMs: MOBILE_RETRY_DELAYS,
        });
        this.scheduleStartupRetry(0);
      }
    }
  }

  private scheduleStartupRetry(attempt: number): void {
    if (attempt >= MOBILE_RETRY_DELAYS.length) {
      this.log('Exhausted mobile startup retries', {
        attempts: MOBILE_RETRY_DELAYS.length,
        finalTaskCount: useBoardStore.getState().tasks.length,
      });
      return;
    }
    this.retryAttempt = attempt;
    this.log('Scheduling mobile startup retry', {
      attempt: attempt + 1,
      totalAttempts: MOBILE_RETRY_DELAYS.length,
      delayMs: MOBILE_RETRY_DELAYS[attempt],
    });
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.loadAll().then(() => {
        // Still no tasks? Try again unless vault events/metadataCache have
        // already kicked in (in which case tasks will be in the store).
        const storeAfter = useBoardStore.getState();
        if (storeAfter.tasks.length === 0) {
          this.log('Mobile startup retry completed with zero tasks, scheduling next', {
            completedAttempt: attempt + 1,
          });
          this.scheduleStartupRetry(attempt + 1);
        } else {
          this.log('Mobile startup retry recovered tasks', {
            completedAttempt: attempt + 1,
            taskCount: useBoardStore.getState().tasks.length,
          });
          this.retryAttempt = 0;
        }
      });
    }, MOBILE_RETRY_DELAYS[attempt]);
  }

  stop(): void {
    this.log('Stopping watcher', {
      eventRefs: this.eventRefs.length,
      metaCacheRefs: this.metaCacheRefs.length,
      pendingCreatedPaths: this.pendingCreatedPaths.size,
      retryAttempt: this.retryAttempt,
    });
    this.started = false;
    for (const ref of this.eventRefs) {
      this.app.vault.offref(ref);
    }
    this.eventRefs = [];
    for (const ref of this.metaCacheRefs) {
      this.app.metadataCache.offref(ref);
    }
    this.metaCacheRefs = [];
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.retryAttempt = 0;
    this.pendingCreatedPaths.clear();
  }

  private registerEvents(): void {
    this.log('Registering vault events');
    const onCreate = this.app.vault.on('create', (file) => {
      if (this.isSandboxTask(file as TFile)) {
        this.log('Vault create event for sandbox task', { filePath: (file as TFile).path });
        this.scheduleReload();
      }
    });

    const onModify = this.app.vault.on('modify', (file) => {
      if (this.isSandboxTask(file as TFile)) {
        this.log('Vault modify event for sandbox task', { filePath: (file as TFile).path });
        this.scheduleReload();
      }
    });

    const onDelete = this.app.vault.on('delete', (file) => {
      if (this.isSandboxTask(file as TFile)) {
        this.log('Vault delete event for sandbox task', { filePath: (file as TFile).path });
        this.scheduleReload();
      }
    });

    this.eventRefs.push(onCreate, onModify, onDelete);

    // On mobile, vault.getFiles() can lag behind the actual sync state.
    // metadataCache.resolved fires after the cache finishes indexing file
    // changes (including files arriving from sync). Listening here ensures
    // the board reloads after sync delivers new/changed task files, fixing
    // the "existing tasks never appear on mobile" issue.
    if (Platform.isMobile) {
      const onResolved = this.app.metadataCache.on('resolved', () => {
        this.log('metadataCache resolved event received on mobile');
        this.scheduleReload();
      });
      this.metaCacheRefs.push(onResolved);
    }
  }

  private isSandboxTask(file: TFile): boolean {
    if (!file || typeof file.path !== 'string') return false;
    const { sandboxFolder, archiveFolder } = this.settings;
    const path = file.path;

    // Must be inside sandbox but NOT inside the archive subfolder
    if (!path.startsWith(sandboxFolder + '/')) return false;
    if (path.startsWith(archiveFolder + '/')) return false;
    if (!path.endsWith('.md')) return false;

    return true;
  }

  private scheduleReload(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
    }
    // Use a longer debounce on mobile to tolerate sync delays
    const delay = Platform.isMobile ? DEBOUNCE_MS_MOBILE : DEBOUNCE_MS;
    this.log('Scheduling reload', {
      delayMs: delay,
      isMobile: Platform.isMobile,
      retryAttempt: this.retryAttempt,
    });
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.loadAll();
    }, delay);
  }

  async loadAll(): Promise<void> {
    const store = useBoardStore.getState();
    const currentStoreTasks = store.tasks;
    store.setLoading(true);
    this.log('loadAll() started', {
      currentStoreTaskCount: store.tasks.length,
      sandboxFolder: this.settings.sandboxFolder,
      archiveFolder: this.settings.archiveFolder,
    });

    try {
      const { sandboxFolder, archiveFolder } = this.settings;
      const files = this.app.vault.getFiles().filter((f) => {
        return (
          f.path.startsWith(sandboxFolder + '/') &&
          !f.path.startsWith(archiveFolder + '/') &&
          f.path.endsWith('.md')
        );
      });

      this.log('Discovered candidate task files', {
        fileCount: files.length,
        sample: files.slice(0, 5).map((f) => f.path),
      });

      const tasks = [];
      const failedPaths = new Set<string>();
      for (const file of files) {
        try {
          let raw: string;
          try {
            raw = await this.app.vault.read(file);
          } catch (readErr) {
            // On mobile (e.g. Google Drive), the file may be indexed but not
            // yet readable directly. Try the metadata cache read as a fallback.
            if (Platform.isMobile) {
              this.log('vault.read() failed, trying cachedRead fallback', {
                filePath: file.path,
                readError: readErr instanceof Error ? readErr.message : String(readErr),
              });
              raw = await this.app.vault.cachedRead(file);
            } else {
              throw readErr;
            }
          }

          if (!raw || raw.trim().length === 0) {
            // File exists but content is empty — likely mid-sync on mobile.
            this.log('Skipping empty file (mid-sync)', { filePath: file.path });
            failedPaths.add(file.path);
            continue;
          }

          const task = parseTask(raw, file.path);
          tasks.push(task);
        } catch (err) {
          // ParseError or read error — log and track path for merge
          this.log('Failed to load/parse task file', {
            filePath: file.path,
            error: err instanceof Error ? err.message : String(err),
          });
          failedPaths.add(file.path);
        }
      }

      if (failedPaths.size > 0) {
        this.log('Some task files failed to load/parse', {
          failedCount: failedPaths.size,
          failedSample: Array.from(failedPaths).slice(0, 5),
          parsedCount: tasks.length,
        });
      }

      // Anti-wipe guard: if task files exist but every single read failed,
      // the vault is likely mid-sync (common on mobile). Preserve current store
      // state rather than wiping all tasks with an empty array.
      if (tasks.length === 0 && failedPaths.size > 0) {
        this.log('Anti-wipe guard activated (all files failed this cycle)', {
          failedCount: failedPaths.size,
          preservedStoreTaskCount: currentStoreTasks.length,
        });
        store.setLoading(false);
        return;
      }

      // Partial-failure merge: when some files exist on disk but temporarily
      // failed to read/parse (e.g. mid-sync on mobile), preserve the existing
      // store version rather than dropping the task. This prevents optimistically-
      // created tasks from disappearing during the write → index → reload cycle.
      if (failedPaths.size > 0) {
        for (const existing of currentStoreTasks) {
          if (failedPaths.has(existing.filePath)) {
            tasks.push(existing);
          }
        }
      }

      // Pending-path guard: preserve store tasks for files that were just created
      // by the plugin but haven't yet appeared in vault.getFiles() on mobile.
      // Once the file loads successfully it is removed from the pending set.
      if (this.pendingCreatedPaths.size > 0) {
        const loadedPaths = new Set(tasks.map((t) => t.filePath));
        for (const existing of currentStoreTasks) {
          if (!this.pendingCreatedPaths.has(existing.filePath)) continue;
          if (loadedPaths.has(existing.filePath)) {
            // File successfully loaded from disk — no longer needs protection
            this.pendingCreatedPaths.delete(existing.filePath);
          } else {
            // File not yet indexed — preserve the optimistic store version
            tasks.push(existing);
          }
        }
        this.log('Processed pending created paths', {
          remainingPending: this.pendingCreatedPaths.size,
        });
      }

      store.loadTasks(tasks);
      this.log('loadAll() completed', {
        loadedTaskCount: tasks.length,
        failedCount: failedPaths.size,
      });
    } catch (err) {
      this.log('loadAll() failed with error', {
        error: err instanceof Error ? err.message : String(err),
      });
      store.setError(err instanceof Error ? err.message : String(err));
      store.setLoading(false);
    }
  }
}
