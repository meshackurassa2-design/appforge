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
  choices?: string[];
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
  apiKey: process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '',
  model: process.env.EXPO_PUBLIC_OPENROUTER_MODEL || 'nvidia/nemotron-3.5-super-vl:free',
  customModel: '',
  reasoningEffort: 'low',
  temperature: 0.35,
};

export const MODEL_PRESETS = [
  {
    id: 'nvidia/nemotron-3.5-super-vl:free',
    label: 'Nemotron 3.5 Super',
    badge: 'Free',
    description: '$0/token · 1M context',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    label: 'Nemotron 3.5 Lightning',
    badge: 'Free · Fast',
    description: '$0/token · Fast replies',
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b',
    label: 'Nemotron 3 Ultra 550B',
    badge: 'Paid',
    description: 'Requires OpenRouter credits',
  },
  {
    id: 'custom',
    label: 'Custom Model',
    badge: 'Custom',
    description: 'Any OpenRouter model slug',
  },
] as const;
