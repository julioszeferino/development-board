// src/obsidian-board-design/components/Column.tsx

import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { Task, TaskStatus } from '../types/task';
import { TaskCard } from './TaskCard';

interface ColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onMoveTask: (id: string, newStatus: TaskStatus) => void;
  onOpenTask: (id: string) => void;
  onArchiveTask: (id: string) => void;
}

const COLUMN_LABELS: Record<TaskStatus, string> = {
  'Backlog': 'Backlog',
  'To Do': 'To Do',
  'In Progress': 'In Progress',
  'Done': 'Done',
  'Blocked': 'Blocked',
};

export function Column({ status, tasks, onMoveTask, onOpenTask, onArchiveTask }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  const totalStoryPoints = tasks.reduce((acc, t) => acc + (t.storyPoints ?? 0), 0);

  return (
    <div
      className={`dev-board__column dev-board__column--${status.toLowerCase().replace(' ', '-')} ${isOver ? 'dev-board__column--over' : ''}`}
      aria-label={`${status} column`}
    >
      <div className="dev-board__column-header">
        <span className="dev-board__column-title">{COLUMN_LABELS[status]}</span>
        <span className="dev-board__column-count">{tasks.length}</span>
        {totalStoryPoints > 0 && (
          <span className="dev-board__column-points">{totalStoryPoints} pts</span>
        )}
      </div>

      <div
        className="dev-board__column-body"
        ref={setNodeRef}
        role="list"
        aria-label={`${status} tasks`}
      >
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onOpen={() => onOpenTask(task.id)}
            onArchive={status === 'Done' ? () => onArchiveTask(task.id) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
