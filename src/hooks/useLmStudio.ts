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

  const DEFAULT_MODELS: LmModel[] = [
    { id: "lmstudio-community/Meta-Llama-3.1-8B-Instruct-GGUF", object: "model" },
    { id: "lmstudio-community/Phi-3.5-mini-instruct-GGUF", object: "model" },
    { id: "lmstudio-community/gemma-2-9b-it-GGUF", object: "model" },
    { id: "lmstudio-community/Mistral-7B-Instruct-v0.3-GGUF", object: "model" },
    { id: "lmstudio-community/Qwen2.5-7B-Instruct-GGUF", object: "model" },
    { id: "gpt-oss", object: "model" },
    { id: "Qwen3", object: "model" },
    { id: "Gemma3", object: "model" },
    { id: "DeepSeek", object: "model" },
  ];

  const loadModels = useCallback(async () => {
    setError(null);
    try {
      const res = await callEdge({ action: "models", lmstudio_url: options.lmstudioUrl });
      const { models: data } = await res.json();
      setModels(data && data.length > 0 ? data : DEFAULT_MODELS);
      setIsOnline(data && data.length > 0);
      if (!selectedModel && data && data.length > 0) setSelectedModel(data[0].id);
      else if (!selectedModel) setSelectedModel(DEFAULT_MODELS[0].id);
    } catch (e: any) {
      setIsOnline(false);
      setModels(DEFAULT_MODELS);
      if (!selectedModel) setSelectedModel(DEFAULT_MODELS[0].id);
    }
  }, [callEdge, options.lmstudioUrl, selectedModel]);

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

    const historyMessages = [...messages, userMsg].map(({ role, content }) => ({ role, content }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      abortRef.current = new AbortController();

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lmstudio`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            action: "chat",
            conversation_id: convId,
            messages: historyMessages,
            model: selectedModel,
            temperature: opts?.temperature ?? activeConversation?.temperature ?? 0.7,
            max_tokens: opts?.max_tokens ?? activeConversation?.max_tokens ?? 2048,
            system_prompt: options.defaultSystemPrompt,
            stream: true,
            lmstudio_url: options.lmstudioUrl,
          }),
          signal: abortRef.current.signal,
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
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
          const data = line.slice(6).trim();
          if (data === "[DONE]") break;
          try {
            const parsed = JSON.parse(data);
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
