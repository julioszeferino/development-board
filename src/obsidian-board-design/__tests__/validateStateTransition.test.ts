// src/obsidian-board-design/__tests__/validateStateTransition.test.ts

import { validateStateTransition } from '../validation/validateStateTransition';
import type { Task, TaskStatus } from '../types/task';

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

const cases: [TaskStatus, TaskStatus, boolean][] = [
  ['Backlog',      'To Do',       true],
  ['Backlog',      'Blocked',     true],
  ['Backlog',      'In Progress', false],
  ['Backlog',      'Done',        false],
  ['To Do',        'In Progress', true],
  ['To Do',        'Backlog',     true],
  ['To Do',        'Blocked',     true],
  ['To Do',        'Done',        false],
  ['In Progress',  'Done',        true],
  ['In Progress',  'Blocked',     true],
  ['In Progress',  'To Do',       true],
  ['In Progress',  'Backlog',     false],
  ['Blocked',      'To Do',       true],
  ['Blocked',      'In Progress', true],
  ['Blocked',      'Backlog',     false],
  ['Done',         'Backlog',     true],
  ['Done',         'To Do',       false],
];

describe('validateStateTransition — allowed transitions matrix', () => {
  test.each(cases)('%s → %s should be valid=%s', (from, to, expected) => {
    const task: Task = { ...baseTask, status: from };
    const result = validateStateTransition(task, to, []);
    expect(result.valid).toBe(expected);
  });
});

describe('validateStateTransition — Done blocked by pending children', () => {
  it('blocks Done when children are pending', () => {
    const child: Task = { ...baseTask, id: 'TSK-002', status: 'In Progress' };
    const parent: Task = { ...baseTask, id: 'TSK-001', status: 'In Progress', childIds: ['TSK-002'] };
    const result = validateStateTransition(parent, 'Done', [parent, child]);
    expect(result.valid).toBe(false);
    expect(result.errors[0].field).toBe('children');
  });

  it('allows Done when all children are Done', () => {
    const child: Task = { ...baseTask, id: 'TSK-002', status: 'Done' };
    const parent: Task = { ...baseTask, id: 'TSK-001', status: 'In Progress', childIds: ['TSK-002'] };
    const result = validateStateTransition(parent, 'Done', [parent, child]);
    expect(result.valid).toBe(true);
  });

  it('allows Done when there are no children', () => {
    const task: Task = { ...baseTask, status: 'In Progress', childIds: [] };
    const result = validateStateTransition(task, 'Done', [task]);
    expect(result.valid).toBe(true);
  });
});
