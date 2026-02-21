import { useCallback, useEffect, useRef, useState } from "react";

export type GatewayStatus =
  | "disconnected"
  | "connecting"
  | "authenticating"
  | "connected"
  | "error";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  ts: number;
  aborted?: boolean;
}

export interface OpenClawConfig {
  gatewayUrl?: string;
  authToken?: string;
  authPassword?: string;
  clientId?: string;
  enabled?: boolean;
}

interface WsFrame {
  type: "req" | "res" | "event";
  id?: string;
  method?: string;
  params?: unknown;
  ok?: boolean;
  payload?: unknown;
  error?: { code: string; message: string };
  event?: string;
  seq?: number;
}

export function useOpenClawGateway(config: OpenClawConfig = {}) {
  const {
    gatewayUrl = "ws://127.0.0.1:18789",
    authToken,
    authPassword,
    clientId: configClientId,
    enabled = true,
  } = config;

  const [status, setStatus] = useState<GatewayStatus>("disconnected");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingRef = useRef<Map<string, (payload: unknown) => void>>(new Map());
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clientId = useRef<string>(
    configClientId ??
      localStorage.getItem("openclaw_client_id") ??
      `webchat-${crypto.randomUUID()}`
  );
  useEffect(() => {
    localStorage.setItem("openclaw_client_id", clientId.current);
  }, []);

  const nextId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const send = useCallback((frame: WsFrame) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(frame));
    }
  }, []);

  const rpc = useCallback(
    <T = unknown>(method: string, params?: unknown): Promise<T> =>
      new Promise((resolve, reject) => {
        const id = nextId();
        pendingRef.current.set(id, (payload) => resolve(payload as T));
        send({ type: "req", id, method, params });
        setTimeout(() => {
          if (pendingRef.current.has(id)) {
            pendingRef.current.delete(id);
            reject(new Error(`RPC timeout: ${method}`));
          }
        }, 15_000);
      }),
    [send]
  );

  const fetchHistory = useCallback(async () => {
    try {
      const payload = await rpc<{ entries: unknown[] }>("chat.history");
      const entries = payload?.entries ?? [];
      const parsed: ChatMessage[] = entries
        .filter((e: any) => e.role && e.content)
        .map((e: any) => ({
          id: e.id ?? nextId(),
          role: e.role,
          content: typeof e.content === "string" ? e.content : JSON.stringify(e.content),
          ts: e.ts ?? Date.now(),
          aborted: e.aborted ?? false,
        }));
      setMessages(parsed);
    } catch (err) {
      console.warn("[OpenClaw] Impossibile caricare la history:", err);
    }
  }, [rpc]);

  const doHandshake = useCallback(
    async (challengeNonce?: string) => {
      setStatus("authenticating");

      const authField: Record<string, string> = {};
      if (authToken) authField.token = authToken;
      else if (authPassword) authField.password = authPassword;

      try {
        const id = nextId();
        const connectFrame: WsFrame = {
          type: "req",
          id,
          method: "connect",
          params: {
            minProtocol: 3,
            maxProtocol: 3,
            client: {
              id: clientId.current,
              version: "1.0.0",
              platform: "web",
              mode: "operator",
            },
            role: "operator",
            scopes: ["operator.read", "operator.write"],
            caps: [],
            commands: [],
            permissions: {},
            auth: authField,
            locale: navigator.language ?? "it-IT",
            userAgent: `openclaw-webchat/1.0.0`,
            ...(challengeNonce && {
              device: {
                id: clientId.current,
                nonce: challengeNonce,
              },
            }),
          },
        };

        await new Promise<void>((resolve, reject) => {
          pendingRef.current.set(id, (payload: any) => {
            if (payload?.type === "hello-ok") {
              if (payload?.auth?.deviceToken) {
                localStorage.setItem("openclaw_device_token", payload.auth.deviceToken);
              }
              resolve();
            } else {
              reject(new Error("Handshake fallito: risposta inattesa"));
            }
          });
          send(connectFrame);
        });

        setStatus("connected");
        setError(null);
        await fetchHistory();
      } catch (err: any) {
        setStatus("error");
        setError(err?.message ?? "Errore di autenticazione");
      }
    },
    [authToken, authPassword, send, fetchHistory]
  );

  const handleMessage = useCallback(
    (raw: string) => {
      let frame: WsFrame;
      try {
        frame = JSON.parse(raw);
      } catch {
        return;
      }

      if (frame.type === "res" && frame.id) {
        const resolver = pendingRef.current.get(frame.id);
        if (resolver) {
          pendingRef.current.delete(frame.id);
          resolver(frame.payload);
        }
        return;
      }

      if (frame.type === "event") {
        const payload = frame.payload as any;
        switch (frame.event) {
          case "connect.challenge":
            doHandshake(payload?.nonce);
            break;
          case "chat.message":
          case "chat.stream":
            if (payload?.role && payload?.content) {
              const msg: ChatMessage = {
                id: payload.id ?? nextId(),
                role: payload.role,
                content: payload.content,
                ts: payload.ts ?? Date.now(),
                aborted: payload.aborted ?? false,
              };
              setMessages((prev) => {
                const idx = prev.findIndex((m) => m.id === msg.id);
                if (idx >= 0) {
                  const updated = [...prev];
                  updated[idx] = msg;
                  return updated;
                }
                return [...prev, msg];
              });
            }
            break;
          case "session.reset":
            setMessages([]);
            break;
          default:
            break;
        }
      }
    },
    [doHandshake]
  );

  const connect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    setStatus("connecting");
    setError(null);

    const ws = new WebSocket(gatewayUrl);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      setTimeout(() => {
        if (status !== "connected" && status !== "authenticating") {
          doHandshake();
        }
      }, 500);
    });

    ws.addEventListener("message", (e) => handleMessage(e.data));

    ws.addEventListener("close", () => {
      setStatus("disconnected");
      reconnectTimerRef.current = setTimeout(() => connect(), 3_000);
    });

    ws.addEventListener("error", () => {
      setStatus("error");
      setError("Impossibile connettersi al Gateway OpenClaw.");
    });
  }, [gatewayUrl, doHandshake, handleMessage, status]);

  useEffect(() => {
    if (!enabled) {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      setStatus("disconnected");
      setError(null);
      return;
    }
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatewayUrl, enabled]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (status !== "connected" || !text.trim()) return;
      const userMsg: ChatMessage = {
        id: nextId(),
        role: "user",
        content: text.trim(),
        ts: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      try {
        await rpc("chat.send", {
          message: text.trim(),
          idempotencyKey: userMsg.id,
        });
      } catch (err: any) {
        setError(`Invio fallito: ${err?.message}`);
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      }
    },
    [status, rpc]
  );

  const resetSession = useCallback(async () => {
    await rpc("sessions.reset");
    setMessages([]);
  }, [rpc]);

  return {
    status,
    messages,
    error,
    sendMessage,
    resetSession,
    reconnect: connect,
  };
}
