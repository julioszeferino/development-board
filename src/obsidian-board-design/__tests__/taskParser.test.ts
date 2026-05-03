// src/obsidian-board-design/__tests__/taskParser.test.ts

import { parseTask } from '../services/taskParser';
import { serializeTask } from '../services/taskSerializer';
import { ParseError } from '../types/validation';

const VALID_MD = `---
id: TSK-042
title: Revisar PR de autenticacao
status: In Progress
type: Feature
priority: High
context: Work
story_points: 3
energy_level: High
created_at: "2026-05-01"
due_date: "2026-05-05"
in_progress_since: "2026-05-02"
blocked: false
tags:
  - auth
  - pr-review
parent: TSK-010
children:
  - TSK-043
archived: false
archived_at: null
comments:
  - text: "Check test coverage"
    created_at: "2026-05-02"
---

## Description

Review PR #87.
`;

describe('parseTask', () => {
  it('parses a valid markdown file into a Task', () => {
    const task = parseTask(VALID_MD, 'tasks/TSK-042 - Revisar PR.md');
    expect(task.id).toBe('TSK-042');
    expect(task.title).toBe('Revisar PR de autenticacao');
    expect(task.status).toBe('In Progress');
    expect(task.storyPoints).toBe(3);
    expect(task.energyLevel).toBe('High');
    expect(task.tags).toEqual(['auth', 'pr-review']);
    expect(task.parentId).toBe('TSK-010');
    expect(task.childIds).toEqual(['TSK-043']);
    expect(task.comments).toHaveLength(1);
    expect(task.comments[0].text).toBe('Check test coverage');
    expect(task.bodyMarkdown).toContain('Review PR #87');
  });

  it('throws ParseError for missing id', () => {
    const bad = VALID_MD.replace('id: TSK-042', 'id: ""');
    expect(() => parseTask(bad, 'tasks/bad.md')).toThrow(ParseError);
  });

  it('throws ParseError for invalid story_points', () => {
    const bad = VALID_MD.replace('story_points: 3', 'story_points: 4');
    expect(() => parseTask(bad, 'tasks/bad.md')).toThrow(ParseError);
  });
});

describe('round-trip: parseTask → serializeTask → parseTask', () => {
  it('produces identical Task objects on double parse', () => {
    const task1 = parseTask(VALID_MD, 'tasks/TSK-042.md');
    const serialized = serializeTask(task1);
    const task2 = parseTask(serialized, 'tasks/TSK-042.md');

    expect(task2.id).toBe(task1.id);
    expect(task2.title).toBe(task1.title);
    expect(task2.status).toBe(task1.status);
    expect(task2.storyPoints).toBe(task1.storyPoints);
    expect(task2.energyLevel).toBe(task1.energyLevel);
    expect(task2.tags).toEqual(task1.tags);
    expect(task2.parentId).toBe(task1.parentId);
    expect(task2.childIds).toEqual(task1.childIds);
    expect(task2.comments).toEqual(task1.comments);
    expect(task2.bodyMarkdown.trim()).toBe(task1.bodyMarkdown.trim());
    expect(task2.archived).toBe(task1.archived);
  });
});
