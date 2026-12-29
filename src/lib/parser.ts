import { ProjectFile } from '@/types/appforge';

export interface ParsedOutput {
  summary: string;
  choices: string[];
  files: ProjectFile[];
  activeFilePath: string | null;
  bytesWritten: number;
}

function detectLanguage(path: string): ProjectFile['language'] {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  if (ext === 'html' || ext === 'htm') return 'html';
  if (ext === 'css') return 'css';
  if (ext === 'js' || ext === 'mjs') return 'js';
  if (ext === 'json') return 'json';
  if (ext === 'md') return 'md';
  return 'txt';
}

export function parseAssistantOutput(raw: string): ParsedOutput {
  const summaryMatch = raw.match(/<summary>([\s\S]*?)<\/summary>/i);
  const summary = summaryMatch ? summaryMatch[1].trim() : '';

  const choicesMatch = raw.match(/<choices>([\s\S]*?)<\/choices>/i);
  const choices = choicesMatch
    ? choicesMatch[1]
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const files: ProjectFile[] = [];
  const fileRegex = /<file\s+path=["']([^"']+)["']\s*>([\s\S]*?)<\/file>/gi;
  let match: RegExpExecArray | null;
  while ((match = fileRegex.exec(raw)) !== null) {
    const path = match[1].trim().replace(/^\.?\//, '');
    const content = match[2].replace(/^\n+/, '').replace(/\s+$/, '');
    if (path && content) {
      files.push({
        path,
        content,
        language: detectLanguage(path),
      });
    }
  }

  let activeFilePath: string | null = null;
  const openFileMatches = [...raw.matchAll(/<file\s+path=["']([^"']+)["']\s*>/gi)];
  if (openFileMatches.length > 0) {
    const lastOpen = openFileMatches[openFileMatches.length - 1];
    const afterOpen = raw.slice((lastOpen.index ?? 0) + lastOpen[0].length);
    if (!/<\/file>/i.test(afterOpen)) {
      activeFilePath = lastOpen[1].trim().replace(/^\.?\//, '');
    }
  }

  return {
    summary,
    choices,
    files,
    activeFilePath,
    bytesWritten: raw.length,
  };
}

export function mergeProjectFiles(
  existing: ProjectFile[],
  updates: ProjectFile[]
): ProjectFile[] {
  const map = new Map<string, ProjectFile>();
  for (const f of existing) map.set(f.path, f);
  for (const u of updates) map.set(u.path, u);
  return Array.from(map.values()).sort((a, b) => {
    const order = ['index.html', 'styles.css', 'app.js'];
    const ia = order.indexOf(a.path);
    const ib = order.indexOf(b.path);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.path.localeCompare(b.path);
  });
}

export function extractFallbackMessage(raw: string): string {
  const parsed = parseAssistantOutput(raw);
  if (parsed.summary) return parsed.summary;
  const stripped = raw
    .replace(/<file[\s\S]*?<\/file>/gi, '')
    .replace(/<file[\s\S]*$/i, '')
    .replace(/<choices[\s\S]*?<\/choices>/gi, '')
    .replace(/<\/?summary>/gi, '')
    .trim();
  if (stripped) return stripped;
  if (parsed.files.length > 0) {
    return `Updated ${parsed.files.map((f) => f.path).join(', ')}.`;
  }
  return 'Done.';
}
