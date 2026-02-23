import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface LmMessage {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  duration_ms?: number;
  created_at?: string;
}

export interface LmConversation {
  id: string;
  title: string;
  model_id: string;
  temperature: number;
  max_tokens: number;
  created_at: string;
  updated_at: string;
}

export interface LmModel {
  id: string;
  object: string;
}

export interface UseLmStudioOptions {
  lmstudioUrl?: string;
  defaultModel?: string;
  defaultSystemPrompt?: string;
}

export function useLmStudio(options: UseLmStudioOptions = {}) {
  const [messages, setMessages] = useState<LmMessage[]>([]);
  const [conversations, setConversations] = useState<LmConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<LmConversation | null>(null);
  const [models, setModels] = useState<LmModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>(options.defaultModel ?? "");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const callEdge = useCallback(async (payload: object) => {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lmstudio`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error ?? "Request failed");
    }
    return res;
  }, []);

  // Load models DIRECTLY from browser → LM Studio (localhost)
  const loadModels = useCallback(async () => {
    setError(null);
    setIsOnline(null);
    try {
      const res = await fetch(`${options.lmstudioUrl ?? "http://localhost:1234"}/v1/models`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const list: LmModel[] = data.data ?? [];
      setModels(list);
      setIsOnline(true);
      if (!selectedModel && list.length > 0) setSelectedModel(list[0].id);
    } catch {
      setIsOnline(false);
      setError(
        "LM Studio non raggiungibile su " +
        (options.lmstudioUrl ?? "http://localhost:1234") +
        ". Assicurati che sia avviato e che il server API locale sia attivo."
      );
    }
  }, [options.lmstudioUrl, selectedModel]);

  const loadConversations = useCallback(async () => {
    try {
      const res = await callEdge({ action: "list_conversations" });
      const { conversations: data } = await res.json();
      setConversations(data ?? []);
    } catch { /* ignore */ }
  }, [callEdge]);

  const newConversation = useCallback(async (opts?: {
    model?: string;
    systemPrompt?: string;
    temperature?: number;
  }) => {
    setError(null);
    const res = await callEdge({
      action: "new_conversation",
      model: opts?.model ?? selectedModel,
      system_prompt: opts?.systemPrompt ?? options.defaultSystemPrompt,
      temperature: opts?.temperature ?? 0.7,
    });
    const { conversation } = await res.json();
    setActiveConversation(conversation);
    setMessages([]);
    setConversations(prev => [conversation, ...prev]);
    return conversation as LmConversation;
  }, [callEdge, selectedModel, options.defaultSystemPrompt]);

  const loadConversation = useCallback(async (conversationId: string) => {
    const res = await callEdge({ action: "get_conversation", conversation_id: conversationId });
    const { conversation, messages: msgs } = await res.json();
    setActiveConversation(conversation);
    setMessages(msgs ?? []);
    return conversation as LmConversation;
  }, [callEdge]);

  // Send message: calls LM Studio DIRECTLY from browser, saves to DB via edge function
  const sendMessage = useCallback(async (
    content: string,
    opts?: { temperature?: number; max_tokens?: number }
  ) => {
    if (!content.trim()) return;
    setError(null);

    let convId = activeConversation?.id;
    if (!convId) {
      const conv = await newConversation();
      convId = conv.id;
    }

    const userMsg: LmMessage = { role: "user", content };
    const assistantMsg: LmMessage = { role: "assistant", content: "" };
    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
    setIsLoading(true);

    const baseUrl = options.lmstudioUrl ?? "http://localhost:1234";
    const systemMsgs = options.defaultSystemPrompt
      ? [{ role: "system" as const, content: options.defaultSystemPrompt }]
      : [];
    const historyMessages = [...messages, userMsg].map(({ role, content }) => ({ role, content }));
    const allMessages = [...systemMsgs, ...historyMessages];

    try {
      abortRef.current = new AbortController();

      // Save user message to DB (fire-and-forget)
      if (convId) {
        callEdge({ action: "save_message", conversation_id: convId, role: "user", content }).catch(() => {});
      }

      // Call LM Studio DIRECTLY from browser
      const res = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: selectedModel || "local-model",
          messages: allMessages,
          temperature: opts?.temperature ?? activeConversation?.temperature ?? 0.7,
          max_tokens: opts?.max_tokens ?? activeConversation?.max_tokens ?? 2048,
          stream: true,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        throw new Error(
          `LM Studio ha risposto con errore ${res.status}. Verifica che un modello sia caricato.`
        );
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") break;
          try {
            const parsed = JSON.parse(raw);
            const delta = parsed.choices?.[0]?.delta?.content ?? "";
            accumulated += delta;
            setMessages(prev => {
              const updated = [...prev];
              updated[updated.length - 1] = { role: "assistant", content: accumulated };
              return updated;
            });
          } catch { /* skip malformed */ }
        }
      }

      // Persist assistant reply to DB (fire-and-forget)
      if (convId && accumulated) {
        callEdge({
          action: "save_message",
          conversation_id: convId,
          role: "assistant",
          content: accumulated,
        }).catch(() => {});
      }

    } catch (e: any) {
      if (e.name !== "AbortError") {
        setError(e.message);
        setMessages(prev => prev.slice(0, -2));
      }
    } finally {
      setIsStreaming(false);
      setIsLoading(false);
    }
  }, [activeConversation, messages, selectedModel, newConversation, options, callEdge]);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
    setActiveConversation(null);
    setError(null);
  }, []);

  return {
    messages, conversations, activeConversation,
    models, selectedModel, isLoading, isStreaming, error, isOnline,
    setSelectedModel, loadModels, loadConversations,
    newConversation, loadConversation, sendMessage, stopStreaming, clearChat,
  };
}
