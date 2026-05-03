// src/obsidian-board-design/components/TaskModal.tsx

import React, { useState, useEffect, useRef } from 'react';
import { useBoardStore } from '../store/boardStore';
import type { Task, TaskStatus, TaskType, Priority, EnergyLevel, Context, StoryPoints } from '../types/task';

const STORY_POINTS: StoryPoints[] = [1, 2, 3, 5, 8, 13, null];
const ENERGY_LEVELS: (EnergyLevel | null)[] = [null, 'Low', 'Medium', 'High'];

interface TaskModalProps {
  taskId: string | null; // null = create mode
  onClose: () => void;
  onSave?: (task: Task) => Promise<void>;
  onCreate?: (partial: Partial<Task>) => Promise<void>;
  defaultValues?: Partial<Task>;
}

export function TaskModal({ taskId, onClose, onSave, onCreate, defaultValues }: TaskModalProps) {
  const tasks = useBoardStore((s) => s.tasks);
  const updateTask = useBoardStore((s) => s.updateTask);

  const existingTask = taskId ? tasks.find((t) => t.id === taskId) ?? null : null;
  const isEdit = existingTask !== null;

  const [title, setTitle] = useState(existingTask?.title ?? defaultValues?.title ?? '');
  const [type, setType] = useState<TaskType>(existingTask?.type ?? defaultValues?.type ?? 'Task');
  const [priority, setPriority] = useState<Priority>(existingTask?.priority ?? defaultValues?.priority ?? 'Medium');
  const [context, setContext] = useState<Context>(existingTask?.context ?? defaultValues?.context ?? 'Work');
  const [tags, setTags] = useState((existingTask?.tags ?? defaultValues?.tags ?? []).join(', '));
  const [storyPoints, setStoryPoints] = useState<StoryPoints>(existingTask?.storyPoints ?? defaultValues?.storyPoints ?? null);
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel | null>(existingTask?.energyLevel ?? defaultValues?.energyLevel ?? null);
  const [dueDate, setDueDate] = useState(existingTask?.dueDate ?? defaultValues?.dueDate ?? '');
  const [body, setBody] = useState(existingTask?.bodyMarkdown ?? defaultValues?.bodyMarkdown ?? '');
  const [newComment, setNewComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Focus title on open
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // Escape to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  // Focus trap
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Title is required');
      titleRef.current?.focus();
      return;
    }

    // Block Done if pending children
    if (isEdit && existingTask && existingTask.childIds.length > 0) {
      const pendingChildren = (existingTask.childIds ?? []).filter((cid) => {
        const child = tasks.find((t) => t.id === cid);
        return child && child.status !== 'Done';
      });
      if (pendingChildren.length > 0 && existingTask.status === 'Done') {
        setError(`Cannot save as Done — pending children: ${pendingChildren.join(', ')}`);
        return;
      }
    }

    setIsSaving(true);
    setError(null);

    const partial: Partial<Task> = {
      title: title.trim(),
      type,
      priority,
      context,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      storyPoints,
      energyLevel,
      dueDate: dueDate || null,
      bodyMarkdown: body,
    };

    if (isEdit && existingTask) {
      updateTask(existingTask.id, partial);
      if (onSave) await onSave({ ...existingTask, ...partial } as Task);
    } else if (!isEdit && onCreate) {
      await onCreate(partial);
    }

    setIsSaving(false);
    onClose();
  };

  const handleAddComment = () => {
    if (!newComment.trim() || !existingTask) return;
    const comment = { text: newComment.trim(), createdAt: new Date().toISOString().split('T')[0] };
    updateTask(existingTask.id, {
      comments: [...existingTask.comments, comment],
    });
    setNewComment('');
  };

  const childTasks = isEdit && existingTask
    ? existingTask.childIds.map((id) => tasks.find((t) => t.id === id)).filter(Boolean) as Task[]
    : [];

  return (
    <div
      className="dev-board__modal-overlay"
      ref={overlayRef}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? `Edit task ${existingTask?.id}` : 'Create new task'}
    >
      <div className="dev-board__modal">
        <div className="dev-board__modal-header">
          <h2 className="dev-board__modal-title">
            {isEdit ? `Edit ${existingTask?.id}` : 'New Task'}
          </h2>
          <button
            className="dev-board__modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {error && <div className="dev-board__modal-error" role="alert">{error}</div>}

        <div className="dev-board__modal-body">
          {/* Title */}
          <div className="dev-board__field">
            <label htmlFor="modal-title" className="dev-board__label">Title *</label>
            <input
              id="modal-title"
              ref={titleRef}
              type="text"
              className="dev-board__input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
            />
          </div>

          {/* Type + Priority row */}
          <div className="dev-board__field-row">
            <div className="dev-board__field">
              <label htmlFor="modal-type" className="dev-board__label">Type</label>
              <select id="modal-type" className="dev-board__select" value={type} onChange={(e) => setType(e.target.value as TaskType)}>
                {(['Task', 'Bug', 'Feature', 'Improvement'] as TaskType[]).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="dev-board__field">
              <label htmlFor="modal-priority" className="dev-board__label">Priority</label>
              <select id="modal-priority" className="dev-board__select" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {(['Low', 'Medium', 'High', 'Critical'] as Priority[]).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Context + Story Points row */}
          <div className="dev-board__field-row">
            <div className="dev-board__field">
              <label htmlFor="modal-context" className="dev-board__label">Context</label>
              <select id="modal-context" className="dev-board__select" value={context} onChange={(e) => setContext(e.target.value as Context)}>
                <option value="Work">Work</option>
                <option value="Life">Life</option>
              </select>
            </div>
            <div className="dev-board__field">
              <label htmlFor="modal-points" className="dev-board__label">Story Points</label>
              <select id="modal-points" className="dev-board__select" value={storyPoints ?? ''} onChange={(e) => setStoryPoints(e.target.value === '' ? null : Number(e.target.value) as StoryPoints)}>
                <option value="">—</option>
                {STORY_POINTS.filter((sp): sp is Exclude<StoryPoints, null> => sp !== null).map((sp) => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Energy + Due Date row */}
          <div className="dev-board__field-row">
            <div className="dev-board__field">
              <label htmlFor="modal-energy" className="dev-board__label">Energy Level</label>
              <select id="modal-energy" className="dev-board__select" value={energyLevel ?? ''} onChange={(e) => setEnergyLevel((e.target.value || null) as EnergyLevel | null)}>
                <option value="">—</option>
                {(['Low', 'Medium', 'High'] as EnergyLevel[]).map((e) => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>
            <div className="dev-board__field">
              <label htmlFor="modal-due" className="dev-board__label">Due Date</label>
              <input
                id="modal-due"
                type="date"
                className="dev-board__input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Tags */}
          <div className="dev-board__field">
            <label htmlFor="modal-tags" className="dev-board__label">Tags (comma-separated)</label>
            <input
              id="modal-tags"
              type="text"
              className="dev-board__input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="auth, backend, pr-review"
            />
          </div>

          {/* Description (edit mode only) */}
          {isEdit && (
            <div className="dev-board__field">
              <label htmlFor="modal-body" className="dev-board__label">Description (Markdown)</label>
              <textarea
                id="modal-body"
                className="dev-board__textarea"
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Task description in Markdown…"
              />
            </div>
          )}

          {/* Children checklist (edit mode only) */}
          {isEdit && childTasks.length > 0 && (
            <div className="dev-board__field">
              <div className="dev-board__label">Children</div>
              <ul className="dev-board__children-list">
                {childTasks.map((child) => (
                  <li key={child.id} className="dev-board__child-item">
                    <input
                      type="checkbox"
                      checked={child.status === 'Done'}
                      readOnly
                      aria-label={`${child.id} is ${child.status}`}
                    />
                    <span className={child.status === 'Done' ? 'dev-board__child-done' : ''}>
                      {child.id} — {child.title}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Comments (edit mode only) */}
          {isEdit && existingTask && (
            <div className="dev-board__field">
              <div className="dev-board__label">Comments</div>
              <ul className="dev-board__comments">
                {existingTask.comments.map((c, i) => (
                  <li key={i} className="dev-board__comment">
                    <span className="dev-board__comment-date">{c.createdAt}</span>
                    <span className="dev-board__comment-text">{c.text}</span>
                  </li>
                ))}
              </ul>
              <div className="dev-board__comment-input-row">
                <input
                  type="text"
                  className="dev-board__input"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment…"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddComment(); }}
                />
                <button
                  className="dev-board__btn"
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                >
                  Add
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="dev-board__modal-footer">
          <button className="dev-board__btn dev-board__btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="dev-board__btn dev-board__btn--primary"
            onClick={() => void handleSave()}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
