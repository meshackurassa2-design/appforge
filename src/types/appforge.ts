export type BuilderMode = 'build' | 'plan';

export type ReasoningEffort = 'off' | 'low' | 'medium' | 'high';

export interface ProjectFile {
  path: string;
  content: string;
  language: 'html' | 'css' | 'js' | 'json' | 'md' | 'txt';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  mode?: BuilderMode;
  filesChanged?: string[];
  timestamp: number;
  model?: string;
  durationMs?: number;
  error?: string;
}

export interface AppProject {
  id: string;
  name: string;
  description: string;
  appType: string;
  visualStyle: string;
  createdAt: number;
  updatedAt: number;
  files: ProjectFile[];
  messages: ChatMessage[];
}

export interface OpenRouterSettings {
  apiKey: string;
  model: string;
  customModel: string;
  reasoningEffort: ReasoningEffort;
  temperature: number;
}

export const DEFAULT_SETTINGS: OpenRouterSettings = {
  apiKey: '',
  model: 'nvidia/nemotron-3.5-super-vl:free',
  customModel: '',
  reasoningEffort: 'low',
  temperature: 0.35,
};

export const MODEL_PRESETS = [
  {
    id: 'nvidia/nemotron-3.5-super-vl:free',
    label: 'Nemotron 3.5 Super (Free)',
    badge: 'Free · Working',
    description: '$0/token · 1M context · Verified working',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    label: 'Nemotron 3.5 Lightning (Free)',
    badge: 'Free · Fast',
    description: '$0/token · 1M context · Fastest iteration',
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b',
    label: 'Nemotron 3 Ultra 550B',
    badge: 'Paid',
    description: '$0.30/1M in · Requires OpenRouter credits',
  },
  {
    id: 'custom',
    label: 'Custom OpenRouter Model',
    badge: 'Custom',
    description: 'Enter any OpenRouter model slug',
  },
] as const;

export const APP_TYPES = [
  'Web App',
  'Dashboard',
  'Landing Page',
  'Mobile App',
  'Tool / Utility',
  'Interactive Game',
] as const;

export const VISUAL_STYLES = [
  'Sleek Dark',
  'Minimal Light',
  'Vibrant Modern',
  'Warm Editorial',
  'Glassmorphic',
] as const;

export const STARTER_IDEAS = [
  {
    title: 'NOVA Music',
    appType: 'Mobile App',
    style: 'Sleek Dark',
    prompt:
      'Build a sleek music streaming app called NOVA with 10 tracks using rich CSS gradient album covers, Home / Search / Library / Playlists tabs, working playback bar with play/pause/next/prev/progress, and a responsive bottom nav on mobile.',
  },
  {
    title: 'Habit Pulse',
    appType: 'Mobile App',
    style: 'Vibrant Modern',
    prompt:
      'Build a daily habit tracker app with streak counters, add/delete/toggle habits, weekly progress bar, category filters, and localStorage persistence.',
  },
  {
    title: 'Cashflow Board',
    appType: 'Dashboard',
    style: 'Sleek Dark',
    prompt:
      'Build a personal finance dashboard showing balance, income, expenses, an inline SVG spending chart, recent transactions list, and an add-transaction modal.',
  },
  {
    title: 'Studio Landing',
    appType: 'Landing Page',
    style: 'Minimal Light',
    prompt:
      'Build a modern product launch landing page with a sticky responsive navbar, bold hero section, 3-column feature cards, pricing cards, testimonials, and footer.',
  },
] as const;
