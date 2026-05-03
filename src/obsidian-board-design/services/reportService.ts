// src/obsidian-board-design/services/reportService.ts

import type { Task, TaskStatus } from '../types/task';

const COLUMNS: TaskStatus[] = ['Backlog', 'To Do', 'In Progress', 'Blocked', 'Done'];

/**
 * Generates a Mermaid kanban diagram string showing current task distribution.
 * Returns a full markdown code fence block ready to paste into an Obsidian note.
 */
export function generateKanbanSnapshot(tasks: Task[]): string {
  const activeTasks = tasks.filter((t) => !t.archived);

  const lines: string[] = ['```mermaid', 'kanban'];

  for (const status of COLUMNS) {
    const columnTasks = activeTasks.filter((t) => t.status === status);
    lines.push(`  ${status}`);
    for (const task of columnTasks) {
      // Sanitize: remove characters that break Mermaid syntax
      const safeTitle = task.title.replace(/["`]/g, "'").substring(0, 60);
      lines.push(`    ${task.id}["${safeTitle}"]`);
    }
  }

  lines.push('```');
  return lines.join('\n');
}
