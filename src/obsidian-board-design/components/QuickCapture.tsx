// src/obsidian-board-design/components/QuickCapture.tsx
// QuickCapture is wired in main.ts as a command — this file exports the helper.

import { App, Modal } from 'obsidian';

export class QuickCaptureModal extends Modal {
  private readonly onSubmit: (title: string, description: string) => void;

  constructor(app: App, onSubmit: (title: string, description: string) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: 'Quick Capture' });

    // Title field (required)
    contentEl.createEl('label', { text: 'Title *', cls: 'dev-board__quick-label' });
    const titleInput = contentEl.createEl('input', {
      type: 'text',
      placeholder: 'Task title…',
      cls: 'dev-board__quick-input',
    });
    titleInput.style.width = '100%';
    titleInput.style.fontSize = '1em';
    titleInput.style.padding = '0.5em';
    titleInput.style.marginBottom = '0.75em';
    titleInput.focus();

    // Description field (required)
    contentEl.createEl('label', { text: 'Description *', cls: 'dev-board__quick-label' });
    const descInput = contentEl.createEl('textarea', {
      placeholder: 'Brief description…',
      cls: 'dev-board__quick-input',
    });
    descInput.style.width = '100%';
    descInput.style.fontSize = '1em';
    descInput.style.padding = '0.5em';
    descInput.style.minHeight = '80px';
    descInput.style.resize = 'vertical';
    descInput.style.marginBottom = '0.5em';

    // Validation error element
    const errorEl = contentEl.createEl('p', { cls: 'dev-board__quick-error' });
    errorEl.style.color = 'var(--color-red)';
    errorEl.style.margin = '0 0 0.5em';
    errorEl.style.display = 'none';

    const submit = () => {
      const title = titleInput.value.trim();
      const description = descInput.value.trim();

      if (!title && !description) {
        errorEl.textContent = 'Title and description are required.';
        errorEl.style.display = 'block';
        titleInput.focus();
        return;
      }
      if (!title) {
        errorEl.textContent = 'Title is required.';
        errorEl.style.display = 'block';
        titleInput.focus();
        return;
      }
      if (!description) {
        errorEl.textContent = 'Description is required.';
        errorEl.style.display = 'block';
        descInput.focus();
        return;
      }

      this.onSubmit(title, description);
      this.close();
    };

    titleInput.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') this.close();
    });

    descInput.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape') this.close();
    });

    const btn = contentEl.createEl('button', { text: 'Add to Backlog', cls: 'mod-cta' });
    btn.style.marginTop = '0.25em';
    btn.addEventListener('click', submit);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
