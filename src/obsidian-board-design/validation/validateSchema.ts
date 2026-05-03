// src/obsidian-board-design/validation/validateSchema.ts
// Layer 1 — Schema validation: shape, types, required fields, enum values

import type { TaskFrontmatter } from '../types/frontmatter';
import { ParseError } from '../types/validation';

const VALID_STATUSES = new Set(['Backlog', 'To Do', 'In Progress', 'Done', 'Blocked']);
const VALID_TYPES    = new Set(['Bug', 'Feature', 'Improvement', 'Task']);
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Critical']);
const VALID_CONTEXTS = new Set(['Work', 'Life']);
const VALID_ENERGY   = new Set(['Low', 'Medium', 'High']);
const VALID_STORY_POINTS = new Set([1, 2, 3, 5, 8, 13, null]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;

function requireString(data: Record<string, unknown>, field: string): string {
  const val = data[field];
  if (typeof val !== 'string' || val.trim() === '') {
    throw new ParseError(`Required field "${field}" is missing or empty`, field);
  }
  return val;
}

function requireEnum(data: Record<string, unknown>, field: string, allowed: Set<string>): string {
  const val = requireString(data, field);
  if (!allowed.has(val)) {
    throw new ParseError(
      `Field "${field}" has invalid value "${val}". Allowed: ${[...allowed].join(', ')}`,
      field,
    );
  }
  return val;
}

function requireIsoDate(data: Record<string, unknown>, field: string): string {
  const val = requireString(data, field);
  if (!ISO_DATE_RE.test(val)) {
    throw new ParseError(`Field "${field}" must be a valid ISO-8601 date string, got "${val}"`, field);
  }
  return val;
}

function optionalIsoDate(data: Record<string, unknown>, field: string): string | null {
  const val = data[field];
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') {
    throw new ParseError(`Field "${field}" must be a string or null`, field);
  }
  if (!ISO_DATE_RE.test(val)) {
    throw new ParseError(`Field "${field}" must be a valid ISO-8601 date string or null, got "${val}"`, field);
  }
  return val;
}

export function validateSchema(data: unknown): TaskFrontmatter {
  if (typeof data !== 'object' || data === null) {
    throw new ParseError('Frontmatter is missing or not an object');
  }
  const d = data as Record<string, unknown>;

  const id       = requireString(d, 'id');
  const title    = requireString(d, 'title');
  const status   = requireEnum(d, 'status', VALID_STATUSES);
  const type     = requireEnum(d, 'type', VALID_TYPES);
  const priority = requireEnum(d, 'priority', VALID_PRIORITIES);
  const context  = requireEnum(d, 'context', VALID_CONTEXTS);
  const createdAt = requireIsoDate(d, 'created_at');

  // Optional enum
  const energyRaw = d['energy_level'];
  if (energyRaw !== null && energyRaw !== undefined && typeof energyRaw === 'string') {
    if (!VALID_ENERGY.has(energyRaw)) {
      throw new ParseError(
        `Field "energy_level" has invalid value "${energyRaw}". Allowed: Low, Medium, High`,
        'energy_level',
      );
    }
  }

  // Story points — must be a Fibonacci number or null
  const spRaw = d['story_points'] ?? null;
  if (!VALID_STORY_POINTS.has(spRaw as number | null)) {
    throw new ParseError(
      `Field "story_points" must be one of 1, 2, 3, 5, 8, 13 or null, got "${spRaw}"`,
      'story_points',
    );
  }

  // Boolean fields
  if (typeof d['blocked'] !== 'boolean') {
    throw new ParseError('Field "blocked" must be a boolean', 'blocked');
  }
  if (typeof d['archived'] !== 'boolean') {
    throw new ParseError('Field "archived" must be a boolean', 'archived');
  }

  // Arrays
  if (!Array.isArray(d['tags'])) {
    throw new ParseError('Field "tags" must be an array', 'tags');
  }
  if (!Array.isArray(d['children'])) {
    throw new ParseError('Field "children" must be an array', 'children');
  }
  if (!Array.isArray(d['comments'])) {
    throw new ParseError('Field "comments" must be an array', 'comments');
  }

  // Validate comments shape
  const comments = d['comments'] as unknown[];
  for (const [i, c] of comments.entries()) {
    if (typeof c !== 'object' || c === null) {
      throw new ParseError(`Comment at index ${i} must be an object`, 'comments');
    }
    const co = c as Record<string, unknown>;
    if (typeof co['text'] !== 'string') {
      throw new ParseError(`Comment[${i}].text must be a string`, 'comments');
    }
    if (typeof co['created_at'] !== 'string') {
      throw new ParseError(`Comment[${i}].created_at must be a string`, 'comments');
    }
  }

  return {
    id,
    title,
    status,
    type,
    priority,
    context,
    tags: d['tags'] as string[],
    story_points: spRaw as 1 | 2 | 3 | 5 | 8 | 13 | null,
    energy_level: energyRaw !== undefined && energyRaw !== null ? (energyRaw as string) : null,
    created_at: createdAt,
    updated_at: optionalIsoDate(d, 'updated_at') ?? createdAt,
    due_date: optionalIsoDate(d, 'due_date'),
    in_progress_since: optionalIsoDate(d, 'in_progress_since'),
    blocked: d['blocked'] as boolean,
    parent: typeof d['parent'] === 'string' ? d['parent'] : null,
    children: d['children'] as string[],
    archived: d['archived'] as boolean,
    archived_at: optionalIsoDate(d, 'archived_at'),
    comments: d['comments'] as Array<{ text: string; created_at: string }>,
  };
}
