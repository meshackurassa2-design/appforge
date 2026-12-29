import React, { createContext, use, useCallback, useEffect, useRef, useState } from 'react';
import {
  AppProject,
  ChatMessage,
  DEFAULT_SETTINGS,
  OpenRouterSettings,
} from '@/types/appforge';
import { generateWithOpenRouter, OpenRouterMessage } from '@/lib/openrouter';
import { extractFallbackMessage, mergeProjectFiles, parseAssistantOutput } from '@/lib/parser';
import { BUILD_SYSTEM_PROMPT, formatWorkspaceFiles } from '@/lib/prompts';
import { loadProjects, loadSettings, saveProjects, saveSettings, uid } from '@/lib/storage';

interface GenerationState {
  projectId: string;
  content: string;
  activeFilePath: string | null;
  bytesWritten: number;
  startedAt: number;
}

interface AppForgeContextValue {
  ready: boolean;
  projects: AppProject[];
  settings: OpenRouterSettings;
  generation: GenerationState | null;
  updateSettings: (next: OpenRouterSettings) => Promise<void>;
  createAndBuildProject: (params: {
    prompt: string;
    appType: string;
    visualStyle: string;
  }) => Promise<string>;
  sendFollowUp: (projectId: string, prompt: string) => Promise<void>;
  stopGeneration: () => void;
  deleteProject: (projectId: string) => void;
  duplicateProject: (projectId: string) => void;
}

const AppForgeContext = createContext<AppForgeContextValue | null>(null);

export function AppForgeProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [projects, setProjects] = useState<AppProject[]>([]);
  const [settings, setSettings] = useState<OpenRouterSettings>(DEFAULT_SETTINGS);
  const [generation, setGeneration] = useState<GenerationState | null>(null);

  const projectsRef = useRef<AppProject[]>(projects);
  projectsRef.current = projects;
  const abortRef = useRef<AbortController | null>(null);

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

  const runBuild = useCallback(
    async (projectId: string, prompt: string, baseProject?: AppProject) => {
      const target = baseProject || projectsRef.current.find((p) => p.id === projectId);
      if (!target) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userMsg: ChatMessage = {
        id: uid('msg'),
        role: 'user',
        content: prompt,
        mode: 'build',
        timestamp: Date.now(),
      };

      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...p, updatedAt: Date.now(), messages: [...p.messages, userMsg] }
            : p
        )
      );

      if (!settings.apiKey.trim()) {
        const missingMsg: ChatMessage = {
          id: uid('msg'),
          role: 'assistant',
          content: '',
          error: 'Add your OpenRouter API key in the Settings tab to build apps.',
          timestamp: Date.now(),
        };
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId ? { ...p, messages: [...p.messages, missingMsg] } : p
          )
        );
        return;
      }

      setGeneration({
        projectId,
        content: '',
        activeFilePath: null,
        bytesWritten: 0,
        startedAt: Date.now(),
      });

      const history: OpenRouterMessage[] = target.messages
        .filter((m) => !m.error && m.content.trim())
        .slice(-6)
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
        }));

      const contextMessage = `${prompt}\n\n## Project Preferences\n- App Type: ${target.appType}\n- Visual Style: ${target.visualStyle}\n- Follow the App vs. Website responsive layout rules and make it fit phone, tablet, and desktop.${formatWorkspaceFiles(target.files)}`;

      const apiMessages: OpenRouterMessage[] = [
        { role: 'system', content: BUILD_SYSTEM_PROMPT },
        ...history,
        { role: 'user', content: contextMessage },
      ];

      try {
        const result = await generateWithOpenRouter(
          apiMessages,
          settings,
          (full) => {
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
          mode: 'build',
          filesChanged: parsed.files.length ? parsed.files.map((f) => f.path) : undefined,
          model: result.model,
          durationMs: result.durationMs,
          timestamp: Date.now(),
        };

        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: Date.now(),
                  files: parsed.files.length ? mergeProjectFiles(p.files, parsed.files) : p.files,
                  messages: [...p.messages, assistantMsg],
                }
              : p
          )
        );
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          setProjects((prev) =>
            prev.map((p) =>
              p.id === projectId
                ? {
                    ...p,
                    messages: [
                      ...p.messages,
                      {
                        id: uid('msg'),
                        role: 'assistant',
                        content: 'Generation stopped.',
                        timestamp: Date.now(),
                      },
                    ],
                  }
                : p
            )
          );
        } else {
          const message =
            err instanceof Error && err.message === 'NO_API_KEY'
              ? 'Add your OpenRouter API key in Settings.'
              : err instanceof Error
                ? err.message
                : 'Failed to generate app.';
          setProjects((prev) =>
            prev.map((p) =>
              p.id === projectId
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
    },
    [settings]
  );

  const createAndBuildProject = useCallback(
    async ({
      prompt,
      appType,
      visualStyle,
    }: {
      prompt: string;
      appType: string;
      visualStyle: string;
    }) => {
      const now = Date.now();
      const shortTitle =
        prompt
          .replace(/^(build|create|make|design)\s+(me\s+)?(a|an)\s+/i, '')
          .split(/[.,\n]/)[0]
          .trim()
          .slice(0, 28) || 'New App';

      const newProject: AppProject = {
        id: uid('proj'),
        name: shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1),
        description: prompt.slice(0, 140),
        appType,
        visualStyle,
        createdAt: now,
        updatedAt: now,
        files: [],
        messages: [],
      };

      setProjects((prev) => [newProject, ...prev]);
      // Fire build asynchronously so Studio opens immediately with the live build UX
      setTimeout(() => {
        runBuild(newProject.id, prompt, newProject);
      }, 40);
      return newProject.id;
    },
    [runBuild]
  );

  const sendFollowUp = useCallback(
    async (projectId: string, prompt: string) => {
      await runBuild(projectId, prompt);
    },
    [runBuild]
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const deleteProject = useCallback((projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  }, []);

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

  return (
    <AppForgeContext
      value={{
        ready,
        projects,
        settings,
        generation,
        updateSettings,
        createAndBuildProject,
        sendFollowUp,
        stopGeneration,
        deleteProject,
        duplicateProject,
      }}
    >
      {children}
    </AppForgeContext>
  );
}

export function useAppForge(): AppForgeContextValue {
  const ctx = use(AppForgeContext);
  if (!ctx) throw new Error('useAppForge must be used inside AppForgeProvider');
  return ctx;
}
