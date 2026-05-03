// src/obsidian-board-design/services/idGenerator.ts

const ID_PREFIX = 'TSK-';
const ID_RANDOM_LENGTH = 10;
const MAX_GENERATION_ATTEMPTS = 25;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomToken(length: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('');
  }

  let out = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * ID_ALPHABET.length);
    out += ID_ALPHABET[idx];
  }
  return out;
}

/**
 * Generates a random task ID in TSK-XXXXXXXXXX format.
 *
 * IDs are intentionally non-sequential to avoid cross-device collisions when
 * multiple offline clients create tasks before vault sync converges.
 */
export function generateId(
  existingIds: string[],
  candidateFactory: () => string = () => `${ID_PREFIX}${randomToken(ID_RANDOM_LENGTH)}`,
  maxAttempts: number = MAX_GENERATION_ATTEMPTS,
): string {
  const existingSet = new Set(existingIds);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = candidateFactory();
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  throw new Error('Could not generate a unique task ID after multiple attempts');
}

/**
 * Derives the canonical file name for a task.
 * e.g. TSK-7K2M9Q4XAB - Revisar PR de autenticacao.md
 */
export function taskFileName(id: string, title: string): string {
  // Sanitize title for filesystem: remove characters not safe on common OS
  const safeTitle = title.replace(/[/\\:*?"<>|]/g, '-').trim();
  return `${id} - ${safeTitle}.md`;
}
