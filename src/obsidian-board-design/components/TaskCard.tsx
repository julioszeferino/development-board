// src/obsidian-board-design/components/TaskCard.tsx

import React, { useMemo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { Task } from '../types/task';
import { useBoardStore } from '../store/boardStore';

const PRIORITY_COLOR: Record<string, string> = {
  Low: '#6ea8fe',
  Medium: '#ffc107',
  High: '#fd7e14',
  Critical: '#dc3545',
};

const ENERGY_LABEL: Record<string, string> = {
  Low: '🔋',
  Medium: '⚡',
  High: '🔥',
};

interface TaskCardProps {
  task: Task;
  onOpen: () => void;
  onArchive?: () => void;
}

export function TaskCard({ task, onOpen, onArchive }: TaskCardProps) {
  const showStoryPoints = useBoardStore((s) => s.showStoryPoints);
  const showEnergyLevel = useBoardStore((s) => s.showEnergyLevel);

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const isOverdue = useMemo(() => {
    if (!task.dueDate || task.status === 'Done') return false;
    const today = new Date().toISOString().split('T')[0];
    return task.dueDate < today;
  }, [task.dueDate, task.status]);

  const inProgressDays = useMemo(() => {
    if (task.status !== 'In Progress' || !task.inProgressSince) return null;
    const since = new Date(task.inProgressSince).getTime();
    const now = Date.now();
    return Math.floor((now - since) / (1000 * 60 * 60 * 24));
  }, [task.status, task.inProgressSince]);

  const style: React.CSSProperties = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : {};

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        'dev-board__card',
        isDragging ? 'dev-board__card--dragging' : '',
        isOverdue ? 'dev-board__card--overdue' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`${task.id}: ${task.title}`}
      onClick={onOpen}
      {...listeners}
      {...attributes}
      role="listitem"
    >
      <div className="dev-board__card-header">
        <span className="dev-board__card-id">{task.id}</span>
        <span
          className="dev-board__card-priority-dot"
          style={{ backgroundColor: PRIORITY_COLOR[task.priority] ?? '#6c757d' }}
          aria-label={`Priority: ${task.priority}`}
          title={`Priority: ${task.priority}`}
        />
      </div>

      <div className="dev-board__card-title">{task.title}</div>

      <div className="dev-board__card-meta">
        <span className="dev-board__card-type">{task.type}</span>
        {showStoryPoints && task.storyPoints !== null && (
          <span className="dev-board__card-points">{task.storyPoints}pt</span>
        )}
        {showEnergyLevel && task.energyLevel && (
          <span
            className="dev-board__card-energy"
            title={`Energy: ${task.energyLevel}`}
          >
            {ENERGY_LABEL[task.energyLevel]}
          </span>
        )}
        {inProgressDays !== null && (
          <span className="dev-board__card-days" title="Days in progress">
            ⏱ {inProgressDays}d
          </span>
        )}
      </div>

      {task.tags.length > 0 && (
        <div className="dev-board__card-tags">
          {task.tags.map((tag) => (
            <span key={tag} className="dev-board__card-tag">
              {tag}
            </span>
          ))}
        </div>
      )}

      {isOverdue && (
        <div className="dev-board__card-overdue-label" aria-label="Overdue">
          Overdue
        </div>
      )}

      {onArchive && (
        <button
          className="dev-board__card-archive-btn"
          onClick={(e) => {
            e.stopPropagation();
            onArchive();
          }}
          aria-label="Archive task"
          title="Archive task"
        >
          Archive
        </button>
      )}
    </div>
  );
}
