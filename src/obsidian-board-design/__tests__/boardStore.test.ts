// src/obsidian-board-design/__tests__/boardStore.test.ts

import { useBoardStore, selectFilteredTasks } from '../store/boardStore';
import type { Task } from '../types/task';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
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
  ...overrides,
});

beforeEach(() => {
  useBoardStore.setState({
    tasks: [],
    filters: { context: 'All', status: 'All', priority: 'All', type: 'All', tags: [], searchQuery: '' },
    activeContext: 'All',
    modalTaskId: null,
    isLoading: false,
    error: null,
    showStoryPoints: true,
    showEnergyLevel: true,
  });
});

describe('boardStore — loadTasks', () => {
  it('replaces the tasks array', () => {
    const tasks = [makeTask(), makeTask({ id: 'TSK-002', title: 'Second' })];
    useBoardStore.getState().loadTasks(tasks);
    expect(useBoardStore.getState().tasks).toHaveLength(2);
  });
});

describe('boardStore — createTask', () => {
  it('appends a new task', () => {
    useBoardStore.getState().createTask(makeTask());
    expect(useBoardStore.getState().tasks).toHaveLength(1);
  });
});

describe('boardStore — updateTask', () => {
  it('updates a specific field', () => {
    useBoardStore.getState().loadTasks([makeTask()]);
    useBoardStore.getState().updateTask('TSK-001', { title: 'Updated' });
    expect(useBoardStore.getState().tasks[0].title).toBe('Updated');
  });
});

describe('boardStore — moveTask', () => {
  it('moves task to a valid status', () => {
    useBoardStore.getState().loadTasks([makeTask()]);
    const result = useBoardStore.getState().moveTask('TSK-001', 'To Do');
    expect(result.success).toBe(true);
    expect(useBoardStore.getState().tasks[0].status).toBe('To Do');
  });

  it('rejects an invalid transition', () => {
    useBoardStore.getState().loadTasks([makeTask()]);
    const result = useBoardStore.getState().moveTask('TSK-001', 'Done');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
    expect(useBoardStore.getState().tasks[0].status).toBe('Backlog');
  });

  it('blocks Done when a child is pending', () => {
    const child = makeTask({ id: 'TSK-002', status: 'In Progress' });
    const parent = makeTask({ id: 'TSK-001', status: 'In Progress', childIds: ['TSK-002'] });
    useBoardStore.getState().loadTasks([parent, child]);
    const result = useBoardStore.getState().moveTask('TSK-001', 'Done');
    expect(result.success).toBe(false);
  });

  it('sets inProgressSince when moving to In Progress', () => {
    useBoardStore.getState().loadTasks([makeTask({ status: 'To Do' })]);
    useBoardStore.getState().moveTask('TSK-001', 'In Progress');
    expect(useBoardStore.getState().tasks[0].inProgressSince).not.toBeNull();
  });

  it('clears inProgressSince when leaving In Progress', () => {
    useBoardStore.getState().loadTasks([
      makeTask({ status: 'In Progress', inProgressSince: '2026-05-01' }),
    ]);
    useBoardStore.getState().moveTask('TSK-001', 'Blocked');
    expect(useBoardStore.getState().tasks[0].inProgressSince).toBeNull();
  });
});

describe('boardStore — archiveTask / restoreTask', () => {
  it('archives a task', () => {
    useBoardStore.getState().loadTasks([makeTask()]);
    useBoardStore.getState().archiveTask('TSK-001', '2026-05-02');
    const t = useBoardStore.getState().tasks[0];
    expect(t.archived).toBe(true);
    expect(t.archivedAt).toBe('2026-05-02');
  });

  it('restores a task', () => {
    useBoardStore.getState().loadTasks([makeTask({ archived: true, archivedAt: '2026-05-02' })]);
    useBoardStore.getState().restoreTask('TSK-001');
    const t = useBoardStore.getState().tasks[0];
    expect(t.archived).toBe(false);
    expect(t.archivedAt).toBeNull();
  });
});

describe('boardStore — selectFilteredTasks', () => {
  it('excludes archived tasks', () => {
    useBoardStore.getState().loadTasks([
      makeTask(),
      makeTask({ id: 'TSK-002', archived: true }),
    ]);
    const visible = selectFilteredTasks(useBoardStore.getState());
    expect(visible).toHaveLength(1);
  });

  it('filters by context', () => {
    useBoardStore.getState().loadTasks([
      makeTask({ context: 'Work' }),
      makeTask({ id: 'TSK-002', context: 'Life' }),
    ]);
    useBoardStore.getState().setContext('Life');
    const visible = selectFilteredTasks(useBoardStore.getState());
    expect(visible).toHaveLength(1);
    expect(visible[0].id).toBe('TSK-002');
  });

  it('filters by searchQuery on title', () => {
    useBoardStore.getState().loadTasks([
      makeTask({ title: 'Fix auth bug' }),
      makeTask({ id: 'TSK-002', title: 'Deploy to prod' }),
    ]);
    useBoardStore.getState().setFilter({ searchQuery: 'auth' });
    const visible = selectFilteredTasks(useBoardStore.getState());
    expect(visible).toHaveLength(1);
    expect(visible[0].title).toBe('Fix auth bug');
  });
});
