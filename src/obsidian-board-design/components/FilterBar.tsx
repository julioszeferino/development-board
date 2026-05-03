// src/obsidian-board-design/components/FilterBar.tsx

import React from 'react';
import { useBoardStore } from '../store/boardStore';

const CONTEXTS = ['All', 'Work', 'Life'] as const;
const STATUSES = ['All', 'Backlog', 'To Do', 'In Progress', 'Done', 'Blocked'] as const;
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Critical'] as const;
const TYPES = ['All', 'Bug', 'Feature', 'Improvement', 'Task'] as const;

export function FilterBar() {
  const filters = useBoardStore((s) => s.filters);
  const activeContext = useBoardStore((s) => s.activeContext);
  const setFilter = useBoardStore((s) => s.setFilter);
  const setContext = useBoardStore((s) => s.setContext);
  const clearFilters = useBoardStore((s) => s.clearFilters);

  return (
    <div className="dev-board__filter-bar" aria-label="Filter controls">
      {/* Context toggle */}
      <div className="dev-board__filter-group dev-board__filter-group--context" role="group" aria-label="Context filter">
        {CONTEXTS.map((ctx) => (
          <button
            key={ctx}
            className={`dev-board__context-btn ${activeContext === ctx ? 'dev-board__context-btn--active' : ''}`}
            onClick={() => setContext(ctx === 'All' ? 'All' : ctx)}
            aria-pressed={activeContext === ctx}
          >
            {ctx}
          </button>
        ))}
      </div>

      {/* Status filter */}
      <div className="dev-board__filter-group">
        <label className="dev-board__filter-label" htmlFor="filter-status">Status</label>
        <select
          id="filter-status"
          className="dev-board__filter-select"
          value={filters.status}
          onChange={(e) => setFilter({ status: e.target.value as typeof filters.status })}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Priority filter */}
      <div className="dev-board__filter-group">
        <label className="dev-board__filter-label" htmlFor="filter-priority">Priority</label>
        <select
          id="filter-priority"
          className="dev-board__filter-select"
          value={filters.priority}
          onChange={(e) => setFilter({ priority: e.target.value as typeof filters.priority })}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Type filter */}
      <div className="dev-board__filter-group">
        <label className="dev-board__filter-label" htmlFor="filter-type">Type</label>
        <select
          id="filter-type"
          className="dev-board__filter-select"
          value={filters.type}
          onChange={(e) => setFilter({ type: e.target.value as typeof filters.type })}
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Search */}
      <div className="dev-board__filter-group dev-board__filter-group--search">
        <label className="dev-board__filter-label" htmlFor="filter-search">Search</label>
        <input
          id="filter-search"
          type="search"
          className="dev-board__filter-input"
          placeholder="Search by title or ID…"
          value={filters.searchQuery}
          onChange={(e) => setFilter({ searchQuery: e.target.value })}
          aria-label="Search tasks"
        />
      </div>

      {/* Clear */}
      <button
        className="dev-board__btn dev-board__btn--ghost"
        onClick={clearFilters}
        aria-label="Clear all filters"
      >
        Clear
      </button>
    </div>
  );
}
