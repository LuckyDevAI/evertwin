import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Gemma3Message {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  tokens_prompt?: number;
  tokens_eval?: number;
  duration_ms?: number;
  created_at?: string;
}

export interface Gemma3Session {
  id: string;
  title: string;
  model: string;
  temperature: number;
  max_tokens: number;
  system_prompt: string;
  total_tokens: number;
  created_at: string;
  updated_at: string;
}

export interface Gemma3Model {
  name: string;
  display_name: string;
  size_gb: number;
  min_ram_gb: number;
  vision: boolean;
  is_default: boolean;
}

export interface OllamaModel {
  name: string;
  size: number;
  digest: string;
}

const OLLAMA_URL = "http://localhost:11434";
const DEFAULT_MODEL = "gemma3:1b";
const DEFAULT_SYSTEM = "You are Gemma, a helpful and concise AI assistant by Google, running locally on the user's device.";

export function useGemma3(ollamaUrl = OLLAMA_URL) {
  const [messages, setMessages] = useState<Gemma3Message[]>([]);
  const [sessions, setSessions] = useState<Gemma3Session[]>([]);
  const [activeSession, setActiveSession] = useState<Gemma3Session | null>(null);
  const [dbModels, setDbModels] = useState<Gemma3Model[]>([]);
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [selectedModel, setSelectedModel] = useState(DEFAULT_MODEL);
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);

  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const callEdge = useCallback(async (payload: object) => {
    const { data: { session } } = await supabase.auth.getSession();
    return fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/gemma3`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify(payload),
      }
    );
  }, []);

  const checkOllama = useCallback(async () => {
    setError(null);
    setIsOnline(null);
    try {
      const res = await fetch(`${ollamaUrl}/api/tags`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list: OllamaModel[] = data.models ?? [];
      setOllamaModels(list);
      setIsOnline(true);
      const gemmaInstalled = list.find(m => m.name.startsWith("gemma3"));
      if (gemmaInstalled) setSelectedModel(gemmaInstalled.name);
    } catch {
      setIsOnline(false);
      setError(
        `Ollama non raggiungibile su ${ollamaUrl}. ` +
        "Esegui: ollama serve  (poi: ollama pull gemma3:1b)"
      );
    }
  }, [ollamaUrl]);

  const loadDbModels = useCallback(async () => {
    const res = await callEdge({ action: "get_models" });
    if (res.ok) {
      const { models } = await res.json();
      setDbModels(models ?? []);
    }
  }, [callEdge]);

  const listSessions = useCallback(async () => {
    const res = await callEdge({ action: "list_sessions" });
    if (res.ok) { const d = await res.json(); setSessions(d.sessions ?? []); }
  }, [callEdge]);

  const newSession = useCallback(async () => {
    setError(null);
    const res = await callEdge({
      action: "new_session",
      model: selectedModel,
      temperature,
      system_prompt: systemPrompt,
      max_tokens: maxTokens,
    });
    if (!res.ok) { setError("Errore creazione sessione"); return null; }
    const { session } = await res.json();
    setActiveSession(session);
    setMessages([]);
    setSessions(prev => [session, ...prev]);
    return session as Gemma3Session;
  }, [callEdge, selectedModel, temperature, systemPrompt, maxTokens]);

  const loadSession = useCallback(async (id: string) => {
    const res = await callEdge({ action: "get_session", session_id: id });
    if (!res.ok) return;
    const { session, messages: msgs } = await res.json();
    setActiveSession(session);
    setMessages(msgs ?? []);
  }, [callEdge]);

  const deleteSession = useCallback(async (id: string) => {
    await callEdge({ action: "delete_session", session_id: id });
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSession?.id === id) { setActiveSession(null); setMessages([]); }
  }, [callEdge, activeSession]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;
    setError(null);

    let sessId = activeSession?.id;
    if (!sessId) {
      const sess = await newSession();
      if (!sess) return;
      sessId = sess.id;
    }

    const userMsg: Gemma3Message = { role: "user", content };
    const assistantMsg: Gemma3Message = { role: "assistant", content: "" };
    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
    setIsLoading(true);

    const history = [
      { role: "system", content: systemPrompt },
      ...messages.map(m => ({ role: m.role, content: m.content })),
      { role: "user", content },
    ];

    const startTime = Date.now();
    callEdge({ action: "save_message", session_id: sessId, role: "user", content, model: selectedModel }).catch(() => {});

    try {
      abortRef.current = new AbortController();
      const res = await fetch(`${ollamaUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: selectedModel,
          messages: history,
          stream: true,
          options: {
            temperature,
            num_predict: maxTokens,
            top_k: 40,
            top_p: 0.95,
            repeat_penalty: 1.1,
          },
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(
          res.status === 404
            ? `Modello "${selectedModel}" non trovato. Esegui: ollama pull ${selectedModel}`
            : `Ollama errore ${res.status}: ${txt}`
        );
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      let finalStats: { prompt_eval_count?: number; eval_count?: number } = {};

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (!line.trim()) continue;
          try {
            const parsed = JSON.parse(line);
            if (parsed.done) { finalStats = parsed; break; }
            accumulated += parsed.message?.content ?? "";
            setMessages(prev => {
              const upd = [...prev];
              upd[upd.length - 1] = { role: "assistant", content: accumulated };
              return upd;
            });
          } catch { /* skip malformed */ }
        }
      }

      const duration = Date.now() - startTime;
      setMessages(prev => {
        const upd = [...prev];
        upd[upd.length - 1] = {
          role: "assistant",
          content: accumulated,
          tokens_prompt: finalStats.prompt_eval_count,
          tokens_eval: finalStats.eval_count,
          duration_ms: duration,
        };
        return upd;
      });

      callEdge({
        action: "save_message",
        session_id: sessId,
        role: "assistant",
        content: accumulated,
        tokens_prompt: finalStats.prompt_eval_count,
        tokens_eval: finalStats.eval_count,
        duration_ms: duration,
        model: selectedModel,
      }).catch(() => {});

    } catch (e: unknown) {
      const ex = e as Error;
      if (ex.name !== "AbortError") {
        setError(ex.message);
        setMessages(prev => prev.slice(0, -2));
      }
    } finally {
      setIsStreaming(false);
      setIsLoading(false);
    }
  }, [
    activeSession, messages, selectedModel, systemPrompt,
    temperature, maxTokens, ollamaUrl, isLoading, newSession, callEdge,
  ]);

  const stopGeneration = useCallback(() => abortRef.current?.abort(), []);

  const clearChat = useCallback(() => {
    setMessages([]);
    setActiveSession(null);
    setError(null);
  }, []);

  const installedGemma3 = ollamaModels.filter(m => m.name.startsWith("gemma3"));
  const isGemmaInstalled = installedGemma3.length > 0;

  return {
    messages, sessions, activeSession,
    dbModels, ollamaModels, installedGemma3, isGemmaInstalled,
    selectedModel, systemPrompt, temperature, maxTokens,
    isLoading, isStreaming, isOnline, error,
    setSelectedModel, setSystemPrompt, setTemperature, setMaxTokens,
    checkOllama, loadDbModels, listSessions,
    newSession, loadSession, deleteSession,
    sendMessage, stopGeneration, clearChat,
  };
}