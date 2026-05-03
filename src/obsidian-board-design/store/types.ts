// src/obsidian-board-design/store/types.ts

import type { Task, TaskStatus, Priority, TaskType, Context } from '../types/task';

export interface FilterState {
  context: Context | 'All';
  status: TaskStatus | 'All';
  priority: Priority | 'All';
  type: TaskType | 'All';
  tags: string[];
  searchQuery: string;
}

export interface BoardState {
  tasks: Task[];
  filters: FilterState;
  activeContext: Context | 'All';
  modalTaskId: string | null | undefined; // undefined = closed, null = create new, string = edit
  isLoading: boolean;
  error: string | null;
  showStoryPoints: boolean;
  showEnergyLevel: boolean;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  context: 'All',
  status: 'All',
  priority: 'All',
  type: 'All',
  tags: [],
  searchQuery: '',
};
