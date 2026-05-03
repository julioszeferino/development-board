// src/obsidian-board-design/services/taskSerializer.ts

import matter from 'gray-matter';
import type { Task } from '../types/task';
import type { TaskFrontmatter } from '../types/frontmatter';

export function serializeTask(task: Task): string {
  const fm: TaskFrontmatter = {
    id: task.id,
    title: task.title,
    status: task.status,
    type: task.type,
    priority: task.priority,
    context: task.context,
    tags: task.tags,
    story_points: task.storyPoints,
    energy_level: task.energyLevel,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
    due_date: task.dueDate,
    in_progress_since: task.inProgressSince,
    blocked: task.blocked,
    parent: task.parentId,
    children: task.childIds,
    archived: task.archived,
    archived_at: task.archivedAt,
    comments: task.comments.map((c) => ({
      text: c.text,
      created_at: c.createdAt,
    })),
  };

  const body = task.bodyMarkdown ? `\n${task.bodyMarkdown}\n` : '';
  return matter.stringify(body, fm as unknown as Record<string, unknown>);
}
