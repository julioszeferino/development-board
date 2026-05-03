// src/obsidian-board-design/types/frontmatter.ts
// Exact shape serialized to/from YAML frontmatter

export interface TaskFrontmatter {
  id: string;
  title: string;
  status: string;
  type: string;
  priority: string;
  context: string;
  tags: string[];
  story_points: 1 | 2 | 3 | 5 | 8 | 13 | null;
  energy_level: string | null;
  created_at: string;
  updated_at: string;
  due_date: string | null;
  in_progress_since: string | null;
  blocked: boolean;
  parent: string | null;
  children: string[];
  archived: boolean;
  archived_at: string | null;
  comments: Array<{ text: string; created_at: string }>;
}
