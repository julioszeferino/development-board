// src/obsidian-board-design/store/boardStore.ts

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Task, TaskStatus, Context } from '../types/task';
import type { FilterState, BoardState } from './types';
import { DEFAULT_FILTER_STATE } from './types';
import { validateStateTransition } from '../validation/validateStateTransition';

interface BoardActions {
  loadTasks: (tasks: Task[]) => void;
  createTask: (task: Task) => void;
  updateTask: (id: string, partial: Partial<Task>) => void;
  moveTask: (id: string, newStatus: TaskStatus) => { success: boolean; error?: string };
  deleteTask: (id: string) => void;
  archiveTask: (id: string, archivedAt: string) => void;
  restoreTask: (id: string) => void;
  setFilter: (partial: Partial<FilterState>) => void;
  setContext: (context: Context | 'All') => void;
  clearFilters: () => void;
  openModal: (taskId: string | null) => void;
  closeModal: () => void;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
  setDisplaySettings: (settings: { showStoryPoints?: boolean; showEnergyLevel?: boolean }) => void;
}

export type BoardStore = BoardState & BoardActions;

export const useBoardStore = create<BoardStore>()(
  immer((set, get) => ({
    // --- State ---
    tasks: [],
    filters: DEFAULT_FILTER_STATE,
    activeContext: 'All',
    modalTaskId: undefined,
    isLoading: false,
    error: null,
    showStoryPoints: true,
    showEnergyLevel: true,

    // --- Actions ---

    loadTasks: (tasks) => {
      set((state) => {
        state.tasks = tasks;
        state.isLoading = false;
        state.error = null;
      });
    },

    createTask: (task) => {
      set((state) => {
        state.tasks.push(task);
      });
    },

    updateTask: (id, partial) => {
      set((state) => {
        const idx = state.tasks.findIndex((t) => t.id === id);
        if (idx !== -1) {
          Object.assign(state.tasks[idx], {
            ...partial,
            updatedAt: new Date().toISOString().split('T')[0],
          });
        }
      });
    },

    moveTask: (id, newStatus) => {
      const { tasks } = get();
      const task = tasks.find((t) => t.id === id);
      if (!task) {
        return { success: false, error: `Task "${id}" not found` };
      }

      const result = validateStateTransition(task, newStatus, tasks);
      if (!result.valid) {
        return { success: false, error: result.errors[0]?.message ?? 'Invalid transition' };
      }

      set((state) => {
        const idx = state.tasks.findIndex((t) => t.id === id);
        if (idx !== -1) {
          state.tasks[idx].status = newStatus;
          state.tasks[idx].blocked = newStatus === 'Blocked';
          state.tasks[idx].updatedAt = new Date().toISOString().split('T')[0];

          if (newStatus === 'In Progress' && !state.tasks[idx].inProgressSince) {
            state.tasks[idx].inProgressSince = new Date().toISOString().split('T')[0];
          }
          if (newStatus !== 'In Progress') {
            state.tasks[idx].inProgressSince = null;
          }
        }
      });

      return { success: true };
    },

    deleteTask: (id) => {
      set((state) => {
        state.tasks = state.tasks.filter((t) => t.id !== id);
      });
    },

    archiveTask: (id, archivedAt) => {
      set((state) => {
        const idx = state.tasks.findIndex((t) => t.id === id);
        if (idx !== -1) {
          state.tasks[idx].archived = true;
          state.tasks[idx].archivedAt = archivedAt;
          state.tasks[idx].status = 'Done';
          state.tasks[idx].inProgressSince = null;
          state.tasks[idx].updatedAt = new Date().toISOString().split('T')[0];
        }
      });
    },

    restoreTask: (id) => {
      set((state) => {
        const idx = state.tasks.findIndex((t) => t.id === id);
        if (idx !== -1) {
          state.tasks[idx].archived = false;
          state.tasks[idx].archivedAt = null;
          state.tasks[idx].updatedAt = new Date().toISOString().split('T')[0];
        }
      });
    },

    setFilter: (partial) => {
      set((state) => {
        Object.assign(state.filters, partial);
      });
    },

    setContext: (context) => {
      set((state) => {
        state.activeContext = context;
        state.filters.context = context;
      });
    },

    clearFilters: () => {
      set((state) => {
        state.filters = DEFAULT_FILTER_STATE;
        state.activeContext = 'All';
      });
    },

    openModal: (taskId) => {
      set((state) => {
        state.modalTaskId = taskId;
      });
    },

    closeModal: () => {
      set((state) => {
        state.modalTaskId = undefined;
      });
    },

    setError: (error) => {
      set((state) => {
        state.error = error;
      });
    },

    setLoading: (loading) => {
      set((state) => {
        state.isLoading = loading;
      });
    },

    setDisplaySettings: (settings) => {
      set((state) => {
        if (settings.showStoryPoints !== undefined) {
          state.showStoryPoints = settings.showStoryPoints;
        }
        if (settings.showEnergyLevel !== undefined) {
          state.showEnergyLevel = settings.showEnergyLevel;
        }
      });
    },
  })),
);

/**
 * Selector: returns tasks filtered by active filter state.
 */
export function selectFilteredTasks(state: BoardStore): Task[] {
  const { tasks, filters } = state;
  return tasks.filter((t) => {
    if (t.archived) return false;
    if (filters.context !== 'All' && t.context !== filters.context) return false;
    if (filters.status !== 'All' && t.status !== filters.status) return false;
    if (filters.priority !== 'All' && t.priority !== filters.priority) return false;
    if (filters.type !== 'All' && t.type !== filters.type) return false;
    if (filters.tags.length > 0 && !filters.tags.every((tag) => t.tags.includes(tag))) return false;
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !t.id.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}
