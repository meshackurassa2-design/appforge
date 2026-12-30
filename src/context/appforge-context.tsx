import React, { createContext, use, useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  AppProject,
  ChatMessage,
  DEFAULT_SETTINGS,
  OpenRouterSettings,
} from '@/types/appforge';
import { generateWithOpenRouter, OpenRouterMessage } from '@/lib/openrouter';
import { notifyError, notifySuccess, typeTick } from '@/lib/haptics';
import { extractFallbackMessage, mergeProjectFiles, parseAssistantOutput } from '@/lib/parser';
import { CONVERSATION_SYSTEM_PROMPT, formatWorkspaceFiles } from '@/lib/prompts';
import { loadProjects, loadSettings, saveProjects, saveSettings, uid } from '@/lib/storage';

export interface GenerationState {
  projectId: string;
  content: string;
  activeFilePath: string | null;
  bytesWritten: number;
  startedAt: number;
}

interface AppForgeContextValue {
  ready: boolean;
  projects: AppProject[];
  activeProjectId: string | null;
  activeProject: AppProject | null;
  settings: OpenRouterSettings;
  generation: GenerationState | null;
  updateSettings: (next: OpenRouterSettings) => Promise<void>;
  startNewChat: () => void;
  selectProject: (projectId: string) => void;
  sendMessage: (text: string, targetProjectId?: string, forceNew?: boolean) => Promise<string>;
  stopGeneration: () => void;
  deleteProject: (projectId: string) => void;
  duplicateProject: (projectId: string) => void;
}

const AppForgeContext = createContext<AppForgeContextValue | null>(null);

export function AppForgeProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [projects, setProjects] = useState<AppProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [settings, setSettings] = useState<OpenRouterSettings>(DEFAULT_SETTINGS);
  const [generation, setGeneration] = useState<GenerationState | null>(null);

  const projectsRef = useRef<AppProject[]>(projects);
  projectsRef.current = projects;
  const abortRef = useRef<AbortController | null>(null);
  const lastChunkAtRef = useRef<number>(0);

  // If iOS suspends JS while backgrounded and freezes a live stream, recover cleanly on resume
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && generation && lastChunkAtRef.current > 0) {
        const stalledMs = Date.now() - lastChunkAtRef.current;
        if (stalledMs > 25000) {
          abortRef.current?.abort();
          setGeneration(null);
        }
      }
    });
    return () => sub.remove();
  }, [generation]);

  useEffect(() => {
    Promise.all([loadProjects(), loadSettings()]).then(([p, s]) => {
      setProjects(p);
      setSettings(s);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (ready) {
      saveProjects(projects);
    }
  }, [projects, ready]);

  const updateSettings = useCallback(async (next: OpenRouterSettings) => {
    setSettings(next);
    await saveSettings(next);
  }, []);

  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    setGeneration(null);
    setActiveProjectId(null);
  }, []);

  const selectProject = useCallback((projectId: string) => {
    setActiveProjectId(projectId);
  }, []);

  const sendMessage = useCallback(
    async (
      rawText: string,
      explicitProjectId?: string,
      forceNew = false
    ): Promise<string> => {
      const text = rawText.trim();
      if (!text) return explicitProjectId || activeProjectId || '';

      let projectId = forceNew ? null : (explicitProjectId ?? activeProjectId);
      let target = projectId ? projectsRef.current.find((p) => p.id === projectId) : undefined;

      if (!target) {
        const now = Date.now();
        const shortTitle =
          text
            .replace(/^(build|create|make|design|i want|give me)\s+(me\s+)?(a|an)\s+/i, '')
            .split(/[.,?\n]/)[0]
            .trim()
            .slice(0, 26) || 'New App';

        target = {
          id: uid('proj'),
          name: shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1),
          description: text.slice(0, 120),
          appType: 'App',
          visualStyle: 'Modern',
          createdAt: now,
          updatedAt: now,
          files: [],
          messages: [],
        };
        projectId = target.id;
        projectsRef.current = [target, ...projectsRef.current];
        setActiveProjectId(projectId);
        setProjects((prev) => [target!, ...prev]);
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userMsg: ChatMessage = {
        id: uid('msg'),
        role: 'user',
        content: text,
        timestamp: Date.now(),
      };

      const pid = target.id;
      const baseFiles = target.files;
      const priorMessages = target.messages;

      setProjects((prev) =>
        prev.map((p) =>
          p.id === pid
            ? { ...p, updatedAt: Date.now(), messages: [...p.messages, userMsg] }
            : p
        )
      );

      if (!settings.apiKey.trim()) {
        notifyError();
        setProjects((prev) =>
          prev.map((p) =>
            p.id === pid
              ? {
                  ...p,
                  messages: [
                    ...p.messages,
                    {
                      id: uid('msg'),
                      role: 'assistant',
                      content: '',
                      error: 'Add your OpenRouter API key in Settings.',
                      timestamp: Date.now(),
                    },
                  ],
                }
              : p
          )
        );
        return pid;
      }

      lastChunkAtRef.current = Date.now();
      setGeneration({
        projectId: pid,
        content: '',
        activeFilePath: null,
        bytesWritten: 0,
        startedAt: Date.now(),
      });

      const history: OpenRouterMessage[] = priorMessages
        .filter((m) => !m.error && m.content.trim())
        .slice(-20)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
        }));

      const contextMessage = `${text}${formatWorkspaceFiles(baseFiles)}`;

      const apiMessages: OpenRouterMessage[] = [
        { role: 'system', content: CONVERSATION_SYSTEM_PROMPT },
        ...history,
        { role: 'user', content: contextMessage },
      ];

      try {
        const result = await generateWithOpenRouter(
          apiMessages,
          settings,
          (full) => {
            lastChunkAtRef.current = Date.now();
            typeTick(190);
            const parsed = parseAssistantOutput(full);
            setGeneration((prev) =>
              prev
                ? {
                    ...prev,
                    content: full,
                    activeFilePath: parsed.activeFilePath,
                    bytesWritten: parsed.bytesWritten,
                  }
                : null
            );
          },
          controller.signal
        );

        const parsed = parseAssistantOutput(result.content);
        const summary = extractFallbackMessage(result.content);

        const assistantMsg: ChatMessage = {
          id: uid('msg'),
          role: 'assistant',
          content: summary,
          choices: parsed.choices.length > 0 ? parsed.choices : undefined,
          filesChanged: parsed.files.length > 0 ? parsed.files.map((f) => f.path) : undefined,
          model: result.model,
          durationMs: result.durationMs,
          timestamp: Date.now(),
        };

        if (parsed.files.length > 0) {
          notifySuccess();
        } else {
          typeTick(0);
        }

        setProjects((prev) =>
          prev.map((p) =>
            p.id === pid
              ? {
                  ...p,
                  updatedAt: Date.now(),
                  files: parsed.files.length > 0 ? mergeProjectFiles(p.files, parsed.files) : p.files,
                  messages: [...p.messages, assistantMsg],
                }
              : p
          )
        );
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          setProjects((prev) =>
            prev.map((p) =>
              p.id === pid
                ? {
                    ...p,
                    messages: [
                      ...p.messages,
                      {
                        id: uid('msg'),
                        role: 'assistant',
                        content: 'Stopped.',
                        timestamp: Date.now(),
                      },
                    ],
                  }
                : p
            )
          );
        } else {
          notifyError();
          const message =
            err instanceof Error && err.message === 'NO_API_KEY'
              ? 'Add your OpenRouter API key in Settings.'
              : err instanceof Error
                ? err.message
                : 'Something went wrong.';
          setProjects((prev) =>
            prev.map((p) =>
              p.id === pid
                ? {
                    ...p,
                    messages: [
                      ...p.messages,
                      {
                        id: uid('msg'),
                        role: 'assistant',
                        content: '',
                        error: message,
                        timestamp: Date.now(),
                      },
                    ],
                  }
                : p
            )
          );
        }
      } finally {
        setGeneration(null);
        abortRef.current = null;
      }

      return pid;
    },
    [activeProjectId, settings]
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const deleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (activeProjectId === projectId) setActiveProjectId(null);
    },
    [activeProjectId]
  );

  const duplicateProject = useCallback((projectId: string) => {
    setProjects((prev) => {
      const orig = prev.find((p) => p.id === projectId);
      if (!orig) return prev;
      const now = Date.now();
      return [
        {
          ...orig,
          id: uid('proj'),
          name: `${orig.name} (Copy)`,
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ];
    });
  }, []);

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;

  return (
    <AppForgeContext
      value={{
        ready,
        projects,
        activeProjectId,
        activeProject,
        settings,
        generation,
        updateSettings,
        startNewChat,
        selectProject,
        sendMessage,
        stopGeneration,
        deleteProject,
        duplicateProject,
      }}>
      {children}
    </AppForgeContext>
  );
}

export function useAppForge(): AppForgeContextValue {
  const ctx = use(AppForgeContext);
  if (!ctx) throw new Error('useAppForge must be used inside AppForgeProvider');
  return ctx;
}
