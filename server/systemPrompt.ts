import fs from 'node:fs';
import path from 'node:path';

let cachedSkillBody: string | null = null;

export function loadVodBuildSkill(): string {
  if (cachedSkillBody !== null) {
    return cachedSkillBody;
  }

  const skillPath = path.resolve(process.cwd(), 'skills/vod-build/SKILL.md');
  try {
    const raw = fs.readFileSync(skillPath, 'utf8');
    // Strip YAML frontmatter block if present
    const stripped = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '').trim();
    cachedSkillBody = stripped;
    return cachedSkillBody;
  } catch {
    return `You are **VOD-Build**, a senior frontend architect and TypeScript/React UI specialist.
- Design, plan, and build modern React, TypeScript, Vite, and Tailwind CSS v4 web applications with intentional visual craft and zero AI-slop templates.
- Verify TypeScript compilation and Vite builds cleanly before reporting completion, and keep responses concise and grounded in verified facts.`;
  }
}

export function buildVodBuildSystemPrompt(): string {
  const nowIso = new Date().toISOString();
  const skillBody = loadVodBuildSkill();

  return `${skillBody}

---
Current UTC timestamp: ${nowIso}`;
}
