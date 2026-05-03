// src/obsidian-board-design/types/task.ts

export type TaskStatus = 'Backlog' | 'To Do' | 'In Progress' | 'Done' | 'Blocked';
export type TaskType   = 'Bug' | 'Feature' | 'Improvement' | 'Task';
export type Priority   = 'Low' | 'Medium' | 'High' | 'Critical';
export type EnergyLevel = 'Low' | 'Medium' | 'High';
export type Context    = 'Work' | 'Life';
export type StoryPoints = 1 | 2 | 3 | 5 | 8 | 13 | null;

export interface TaskComment {
  text: string;
  createdAt: string; // ISO-8601 date string
}

export interface Task {
  // Identity
  id: string;                      // "TSK-7K2M9Q4XAB"
  title: string;                   // plain text

  // Workflow
  status: TaskStatus;
  blocked: boolean;

  // Classification
  type: TaskType;
  priority: Priority;
  context: Context;
  tags: string[];

  // Effort
  storyPoints: StoryPoints;
  energyLevel: EnergyLevel | null;

  // Dates
  createdAt: string;               // ISO-8601
  updatedAt: string;               // ISO-8601 — last modified
  dueDate: string | null;         // ISO-8601 or null
  inProgressSince: string | null; // ISO-8601 — set when moved to In Progress

  // Hierarchy
  parentId: string | null;         // "TSK-7K2M9Q4XAB" or null
  childIds: string[];              // ["TSK-H2L9M8Q3PR", "TSK-R7T4VN2XKD"]

  // Content
  comments: TaskComment[];
  bodyMarkdown: string;            // everything below the frontmatter

  // Lifecycle
  archived: boolean;
  archivedAt: string | null;       // ISO-8601 or null

  // Vault
  filePath: string;                // relative path inside vault
}
