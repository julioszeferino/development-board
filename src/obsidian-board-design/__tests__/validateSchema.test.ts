// src/obsidian-board-design/__tests__/validateSchema.test.ts

import { validateSchema } from '../validation/validateSchema';
import { ParseError } from '../types/validation';

const validData = {
  id: 'TSK-001',
  title: 'Test task',
  status: 'Backlog',
  type: 'Task',
  priority: 'Medium',
  context: 'Work',
  tags: [],
  story_points: null,
  energy_level: null,
  created_at: '2026-05-01',
  due_date: null,
  in_progress_since: null,
  blocked: false,
  parent: null,
  children: [],
  archived: false,
  archived_at: null,
  comments: [],
};

describe('validateSchema', () => {
  it('accepts a fully valid frontmatter object', () => {
    expect(() => validateSchema(validData)).not.toThrow();
  });

  it('throws ParseError when id is missing', () => {
    const data = { ...validData, id: '' };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('throws ParseError for invalid status', () => {
    const data = { ...validData, status: 'Unknown' };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('throws ParseError for invalid story_points', () => {
    const data = { ...validData, story_points: 4 };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('accepts all valid Fibonacci story points', () => {
    for (const sp of [1, 2, 3, 5, 8, 13, null]) {
      expect(() => validateSchema({ ...validData, story_points: sp })).not.toThrow();
    }
  });

  it('throws ParseError for invalid energy_level', () => {
    const data = { ...validData, energy_level: 'Super' };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('throws ParseError for non-boolean blocked', () => {
    const data = { ...validData, blocked: 'false' };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('throws ParseError for invalid ISO date in created_at', () => {
    const data = { ...validData, created_at: 'not-a-date' };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('throws ParseError for comment missing text', () => {
    const data = { ...validData, comments: [{ created_at: '2026-05-01' }] };
    expect(() => validateSchema(data)).toThrow(ParseError);
  });

  it('accepts valid comment objects', () => {
    const data = {
      ...validData,
      comments: [{ text: 'hello', created_at: '2026-05-01' }],
    };
    expect(() => validateSchema(data)).not.toThrow();
  });
});
