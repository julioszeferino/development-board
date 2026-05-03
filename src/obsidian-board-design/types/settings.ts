// src/obsidian-board-design/types/settings.ts

import type { Context, TaskType, Priority } from './task';

export interface DevBoardSettings {
  sandboxFolder: string;     // e.g. "tasks"
  archiveFolder: string;     // e.g. "tasks/archive"
  defaultContext: Context;
  defaultType: TaskType;
  defaultPriority: Priority;
  showStoryPoints: boolean;
  showEnergyLevel: boolean;
}

export const DEFAULT_SETTINGS: DevBoardSettings = {
  sandboxFolder: 'tasks',
  archiveFolder: 'tasks/archive',
  defaultContext: 'Work',
  defaultType: 'Task',
  defaultPriority: 'Medium',
  showStoryPoints: true,
  showEnergyLevel: true,
};
