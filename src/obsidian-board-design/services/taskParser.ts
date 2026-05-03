// src/obsidian-board-design/services/taskParser.ts

import matter from 'gray-matter';
import type { Task, TaskStatus, TaskType, Priority, EnergyLevel, Context, StoryPoints, TaskComment } from '../types/task';
import type { TaskFrontmatter } from '../types/frontmatter';
import { ParseError } from '../types/validation';
import { validateSchema } from '../validation/validateSchema';

export function parseTask(raw: string, filePath: string): Task {
  const parsed = matter(raw);
  const fm = validateSchema(parsed.data); // throws ParseError on invalid schema

  const comments: TaskComment[] = (fm.comments ?? []).map((c) => ({
    text: c.text,
    createdAt: c.created_at,
  }));

  return {
    id: fm.id,
    title: fm.title,
    status: fm.status as TaskStatus,
    blocked: fm.blocked,
    type: fm.type as TaskType,
    priority: fm.priority as Priority,
    context: fm.context as Context,
    tags: fm.tags ?? [],
    storyPoints: fm.story_points as StoryPoints,
    energyLevel: fm.energy_level ? (fm.energy_level as EnergyLevel) : null,
    createdAt: fm.created_at,
    updatedAt: fm.updated_at,
    dueDate: fm.due_date ?? null,
    inProgressSince: fm.in_progress_since ?? null,
    parentId: fm.parent ?? null,
    childIds: fm.children ?? [],
    comments,
    bodyMarkdown: parsed.content.trim(),
    archived: fm.archived,
    archivedAt: fm.archived_at ?? null,
    filePath,
  };
}
