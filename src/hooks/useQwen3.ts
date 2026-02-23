import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Qwen3Message {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  thinking?: string;
  isThinking?: boolean;
  tokens_prompt?: number;
  tokens_eval?: number;
  duration_ms?: number;
  created_at?: string;
}

export interface Qwen3Session {
  id: string;
  title: string;
  model: string;
  thinking_mode: boolean;
  temperature: number;
  total_tokens: number;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface Qwen3Model {
  name: string;
  display_name: string;
  size_gb: number;
  context_len: number;
  is_default: boolean;
}

export interface Qwen3Settings {
  ollama_url: string;
  default_model: string;
  thinking_enabled: boolean;
  temperature: number;
  top_p: number;
  top_k: number;
  max_tokens: number;
  system_prompt: string;
}

const DEFAULT_SETTINGS: Qwen3Settings = {
  ollama_url: "http://localhost:11434",
  default_model: "qwen3:8b",
  thinking_enabled: true,
  temperature: 0.7,
  top_p: 0.9,
  top_k: 20,
  max_tokens: 4096,
  system_prompt: "You are Qwen3, a helpful and precise AI assistant running locally.",
};

interface OllamaChunk {
  model: string;
  message?: { role: string; content: string };
  done: boolean;
  prompt_eval_count?: number;
  eval_count?: number;
  total_duration?: number;
}

export function useQwen3() {
  const [messages, setMessages] = useState<Qwen3Message[]>([]);
  const [sessions, setSessions] = useState<Qwen3Session[]>([]);
  const [activeSession, setActiveSession] = useState<Qwen3Session | null>(null);
  const [dbModels, setDbModels] = useState<Qwen3Model[]>([]);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [settings, setSettings] = useState<Qwen3Settings>(DEFAULT_SETTINGS);
  const [selectedModel, setSelectedModel] = useState("qwen3:8b");
  const [thinkingEnabled, setThinkingEnabled] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const callEdge = useCallback(async (payload: object): Promise<Response> => {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/qwen3`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify(payload),
      }
    );
    return res;
  }, []);

  const checkOllama = useCallback(async (url?: string) => {
    const base = url ?? settings.ollama_url;
    setIsOnline(null);
    setError(null);
    try {
      const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const names: string[] = (data.models ?? []).map((m: { name: string }) => m.name);
      setOllamaModels(names);
      setIsOnline(true);

      const qwen3Available = names.filter(n => n.startsWith("qwen3"));
      if (qwen3Available.length > 0 && !qwen3Available.includes(selectedModel)) {
        setSelectedModel(qwen3Available[0]);
      }
    } catch {
      setIsOnline(false);
      setError(
        `Ollama non raggiungibile su ${base}. ` +
        "Assicurati che Ollama sia avviato: esegui `ollama serve` nel terminale."
      );
    }
  }, [settings.ollama_url, selectedModel]);

  const loadDbModels = useCallback(async () => {
    const res = await callEdge({ action: "get_models" });
    if (res.ok) {
      const { models } = await res.json();
      setDbModels(models ?? []);
    }
  }, [callEdge]);

  const loadSettings = useCallback(async () => {
    const res = await callEdge({ action: "get_settings" });
    if (res.ok) {
      const { settings: s } = await res.json();
      if (s) {
        setSettings({ ...DEFAULT_SETTINGS, ...s });
        setSelectedModel(s.default_model ?? "qwen3:8b");
        setThinkingEnabled(s.thinking_enabled ?? true);
      }
    }
  }, [callEdge]);

  const saveSettings = useCallback(async (patch: Partial<Qwen3Settings>) => {
    const merged = { ...settings, ...patch };
    setSettings(merged);
    await callEdge({ action: "upsert_settings", settings: merged });
  }, [settings, callEdge]);

  const listSessions = useCallback(async () => {
    const res = await callEdge({ action: "list_sessions" });
    if (res.ok) {
      const { sessions: list } = await res.json();
      setSessions(list ?? []);
    }
  }, [callEdge]);

  const newSession = useCallback(async (opts?: {
    model?: string;
    thinking_mode?: boolean;
    temperature?: number;
  }) => {
    setError(null);
    const res = await callEdge({
      action: "new_session",
      model: opts?.model ?? selectedModel,
      thinking_mode: opts?.thinking_mode ?? thinkingEnabled,
      temperature: opts?.temperature ?? settings.temperature,
    });
    if (!res.ok) { setError("Errore creazione sessione"); return null; }
    const { session } = await res.json();
    setActiveSession(session);
    setMessages([]);
    setSessions(prev => [session, ...prev]);
    return session as Qwen3Session;
  }, [callEdge, selectedModel, thinkingEnabled, settings.temperature]);

  const loadSession = useCallback(async (sessionId: string) => {
    const res = await callEdge({ action: "get_session", session_id: sessionId });
    if (!res.ok) return;
    const { session, messages: msgs } = await res.json();
    setActiveSession(session);
    setMessages(msgs ?? []);
    return session as Qwen3Session;
  }, [callEdge]);

  const deleteSession = useCallback(async (sessionId: string) => {
    await callEdge({ action: "delete_session", session_id: sessionId });
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSession?.id === sessionId) {
      setActiveSession(null);
      setMessages([]);
    }
  }, [callEdge, activeSession]);

  const parseThinking = (raw: string): { thinking: string; content: string } => {
    const thinkMatch = raw.match(/^<think>([\s\S]*?)<\/think>\s*/);
    if (thinkMatch) {
      return {
        thinking: thinkMatch[1].trim(),
        content: raw.slice(thinkMatch[0].length).trim(),
      };
    }
    if (raw.startsWith("<think>") && !raw.includes("</think>")) {
      return { thinking: raw.slice(7), content: "" };
    }
    return { thinking: "", content: raw };
  };

  const sendMessage = useCallback(async (
    userContent: string,
    opts?: { temperature?: number; model?: string }
  ) => {
    if (!userContent.trim() || isLoading) return;
    setError(null);

    let sessId = activeSession?.id;
    if (!sessId) {
      const sess = await newSession();
      if (!sess) return;
      sessId = sess.id;
    }

    const model = opts?.model ?? selectedModel;
    const temp = opts?.temperature ?? activeSession?.temperature ?? settings.temperature;
    const base = settings.ollama_url;

    const userMsg: Qwen3Message = { role: "user", content: userContent };
    const assistantMsg: Qwen3Message = { role: "assistant", content: "", thinking: "", isThinking: false };
    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
    setIsLoading(true);
    setIsThinking(false);

    const history: { role: string; content: string }[] = [
      { role: "system", content: settings.system_prompt },
      ...messages.map(m => ({ role: m.role, content: m.content })),
      { role: "user", content: userContent },
    ];

    if (thinkingEnabled && activeSession?.thinking_mode !== false) {
      history[history.length - 1].content += " /think";
    }

    const startTime = Date.now();

    callEdge({
      action: "save_message",
      session_id: sessId,
      role: "user",
      content: userContent,
      model,
    }).catch(() => {});

    try {
      abortRef.current = new AbortController();

      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: history,
          stream: true,
          options: {
            temperature: temp,
            top_p: settings.top_p,
            top_k: settings.top_k,
            num_predict: settings.max_tokens,
          },
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(
          res.status === 404
            ? `Modello "${model}" non trovato. Esegui: ollama pull ${model}`
            : `Ollama errore ${res.status}: ${errText}`
        );
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let rawAccum = "";
      let finalStats: Partial<OllamaChunk> = {};

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (!line.trim()) continue;
          let parsed: OllamaChunk;
          try { parsed = JSON.parse(line); }
          catch { continue; }

          if (parsed.done) {
            finalStats = parsed;
            break;
          }

          rawAccum += parsed.message?.content ?? "";
          const { thinking, content } = parseThinking(rawAccum);
          const currentlyThinking = rawAccum.startsWith("<think>") && !rawAccum.includes("</think>");

          setIsThinking(currentlyThinking);

          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              role: "assistant",
              content,
              thinking,
              isThinking: currentlyThinking,
            };
            return updated;
          });
        }
      }

      const { thinking: finalThinking, content: finalContent } = parseThinking(rawAccum);
      const duration = Date.now() - startTime;

      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: finalContent,
          thinking: finalThinking,
          isThinking: false,
          tokens_prompt: finalStats.prompt_eval_count,
          tokens_eval: finalStats.eval_count,
          duration_ms: duration,
        };
        return updated;
      });

      callEdge({
        action: "save_message",
        session_id: sessId,
        role: "assistant",
        content: finalContent,
        thinking: finalThinking,
        tokens_prompt: finalStats.prompt_eval_count,
        tokens_eval: finalStats.eval_count,
        duration_ms: duration,
        model,
      }).catch(() => {});

    } catch (e: unknown) {
      const err = e as Error;
      if (err.name !== "AbortError") {
        setError(err.message);
        setMessages(prev => prev.slice(0, -2));
      }
    } finally {
      setIsStreaming(false);
      setIsLoading(false);
      setIsThinking(false);
    }
  }, [
    activeSession, messages, selectedModel, settings,
    thinkingEnabled, isLoading, newSession, callEdge,
  ]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setActiveSession(null);
    setError(null);
  }, []);

  return {
    messages, sessions, activeSession,
    dbModels, ollamaModels, settings, selectedModel, thinkingEnabled,
    isLoading, isStreaming, isThinking, isOnline, error,
    setSelectedModel, setThinkingEnabled,
    checkOllama, loadDbModels, loadSettings, saveSettings,
    listSessions, newSession, loadSession, deleteSession,
    sendMessage, stopGeneration, clearMessages,
  };
}
