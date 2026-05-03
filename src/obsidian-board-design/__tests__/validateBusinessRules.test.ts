// src/obsidian-board-design/__tests__/validateBusinessRules.test.ts

import { validateBusinessRules } from '../validation/validateBusinessRules';
import type { Task } from '../types/task';

const baseTask: Task = {
  id: 'TSK-001',
  title: 'Test',
  status: 'Backlog',
  blocked: false,
  type: 'Task',
  priority: 'Medium',
  context: 'Work',
  tags: [],
  storyPoints: null,
  energyLevel: null,
  createdAt: '2026-05-01',
  updatedAt: '2026-05-01',
  dueDate: null,
  inProgressSince: null,
  parentId: null,
  childIds: [],
  comments: [],
  bodyMarkdown: '',
  archived: false,
  archivedAt: null,
  filePath: 'tasks/TSK-001 - Test.md',
};

describe('validateBusinessRules', () => {
  it('passes a clean valid task', () => {
    const result = validateBusinessRules(baseTask, []);
    expect(result.valid).toBe(true);
    expect(result.warnings).toHaveLength(0);
  });

  it('warns when due_date is before created_at', () => {
    const task: Task = { ...baseTask, dueDate: '2026-04-30', createdAt: '2026-05-01' };
    const result = validateBusinessRules(task, []);
    expect(result.warnings.some((w) => w.field === 'due_date')).toBe(true);
  });

  it('warns when parent does not exist in allTasks', () => {
    const task: Task = { ...baseTask, parentId: 'TSK-999' };
    const result = validateBusinessRules(task, []);
    expect(result.warnings.some((w) => w.field === 'parent')).toBe(true);
  });

  it('does not warn when parent exists in allTasks', () => {
    const parent: Task = { ...baseTask, id: 'TSK-999' };
    const task: Task = { ...baseTask, parentId: 'TSK-999' };
    const result = validateBusinessRules(task, [parent]);
    expect(result.warnings.some((w) => w.field === 'parent')).toBe(false);
  });

  it('warns when archived task is not Done', () => {
    const task: Task = { ...baseTask, archived: true, status: 'Backlog' };
    const result = validateBusinessRules(task, []);
    expect(result.warnings.some((w) => w.field === 'status')).toBe(true);
  });

  it('warns when blocked=true but status is not Blocked', () => {
    const task: Task = { ...baseTask, blocked: true, status: 'To Do' };
    const result = validateBusinessRules(task, []);
    expect(result.warnings.some((w) => w.field === 'blocked')).toBe(true);
  });

  it('warns when in_progress_since is set but status is not In Progress', () => {
    const task: Task = { ...baseTask, inProgressSince: '2026-05-01', status: 'Backlog' };
    const result = validateBusinessRules(task, []);
    expect(result.warnings.some((w) => w.field === 'in_progress_since')).toBe(true);
  });
});
