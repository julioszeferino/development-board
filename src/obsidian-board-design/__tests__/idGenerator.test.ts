// src/obsidian-board-design/__tests__/idGenerator.test.ts

import { generateId, taskFileName } from '../services/idGenerator';

describe('generateId', () => {
  it('returns an ID in the expected random format', () => {
    expect(generateId([])).toMatch(/^TSK-[A-Z0-9]{10}$/);
  });

  it('returns a unique ID when the first candidate collides', () => {
    const candidateFactory = jest
      .fn()
      .mockReturnValueOnce('TSK-DUPLICATE')
      .mockReturnValueOnce('TSK-UNIQUE123');

    const id = generateId(['TSK-DUPLICATE'], candidateFactory);
    expect(id).toBe('TSK-UNIQUE123');
    expect(candidateFactory).toHaveBeenCalledTimes(2);
  });

  it('throws when collision retries are exhausted', () => {
    const candidateFactory = jest.fn(() => 'TSK-COLLIDE00');
    expect(() => generateId(['TSK-COLLIDE00'], candidateFactory, 3)).toThrow(
      'Could not generate a unique task ID after multiple attempts',
    );
    expect(candidateFactory).toHaveBeenCalledTimes(3);
  });

  it('can generate many distinct IDs for a growing existing set', () => {
    const generated = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = generateId([...generated]);
      expect(generated.has(id)).toBe(false);
      generated.add(id);
    }
  });
});

describe('taskFileName', () => {
  it('formats correctly', () => {
    expect(taskFileName('TSK-7K2M9Q4XAB', 'Revisar PR')).toBe('TSK-7K2M9Q4XAB - Revisar PR.md');
  });

  it('sanitizes unsafe characters', () => {
    expect(taskFileName('TSK-ABCD1234EF', 'Fix: issue/bug')).toBe('TSK-ABCD1234EF - Fix- issue-bug.md');
  });
});
