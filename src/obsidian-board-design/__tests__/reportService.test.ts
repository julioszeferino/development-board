// src/obsidian-board-design/__tests__/reportService.test.ts

import { generateKanbanSnapshot } from '../services/reportService';
import type { Task } from '../types/task';

const baseTask: Task = {
  id: 'TSK-001',
  title: 'Test task',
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
  filePath: 'tasks/TSK-001 - Test task.md',
};

describe('generateKanbanSnapshot', () => {
  it('returns a mermaid fenced code block', () => {
    const result = generateKanbanSnapshot([baseTask]);
    expect(result).toMatch(/^```mermaid/);
    expect(result).toMatch(/```$/);
  });

  it('includes all 5 column labels', () => {
    const result = generateKanbanSnapshot([]);
    expect(result).toContain('Backlog');
    expect(result).toContain('To Do');
    expect(result).toContain('In Progress');
    expect(result).toContain('Blocked');
    expect(result).toContain('Done');
  });

  it('places tasks under the correct column', () => {
    const tasks: Task[] = [
      { ...baseTask, id: 'TSK-001', status: 'Backlog', title: 'Backlog task' },
      { ...baseTask, id: 'TSK-002', status: 'In Progress', title: 'In progress task' },
    ];
    const result = generateKanbanSnapshot(tasks);
    expect(result).toContain('TSK-001["Backlog task"]');
    expect(result).toContain('TSK-002["In progress task"]');
  });

  it('excludes archived tasks', () => {
    const tasks: Task[] = [
      { ...baseTask, id: 'TSK-001', archived: true, title: 'Should not appear' },
    ];
    const result = generateKanbanSnapshot(tasks);
    expect(result).not.toContain('TSK-001');
  });

  it('sanitizes backticks in task titles', () => {
    const tasks: Task[] = [
      { ...baseTask, id: 'TSK-001', title: 'Fix `null` reference' },
    ];
    const result = generateKanbanSnapshot(tasks);
    // The code fence uses ``` but task title content should not contain backticks
    expect(result).toContain("Fix 'null' reference");
    // Verify the title line itself has no backtick inside the brackets
    const titleLine = result.split('\n').find((l) => l.includes('TSK-001'));
    expect(titleLine).toBeDefined();
    expect(titleLine).not.toContain('`null`');
  });
});
