/*
 * useChat
 * -------
 * The single way components reach the in-app chatbot.
 *
 *   const { isReady, loading, error, messages, sendMessage } = useChat();
 *
 * Lifecycle (tied to the FinSight session):
 *   - On sign in       -> POST /chat/session/start with the FinSight JWT
 *                        (read from storage). The returned chat token lives
 *                        ONLY in React state, never in localStorage.
 *   - Every ~4 minutes -> POST /chat/session/refresh to keep the token alive.
 *   - On logout        -> POST /chat/session/end and clear chat state.
 *   - On token expiry  -> the API broadcasts finsight:unauthorized; we end
 *                        the chat session and show a friendly message.
 *
 * The hook fails loudly when used outside <AuthProvider>.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import { getToken } from "../utils/storage";
import { UNAUTHORIZED_EVENT } from "../constants/app";
import { chatService, setChatAuthorization } from "../services/chatService";
import { toast } from "sonner";

// Refresh roughly one minute before the 5-minute chat token expires.
const REFRESH_INTERVAL_MS = 4 * 60 * 1000;

export function useChat() {
  const { user } = useAuth();
  const [chatToken, setChatToken] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const intervalRef = useRef(null);

  const clearInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const endSession = useCallback(async () => {
    clearInterval();
    try {
      await chatService.endSession();
    } catch {
      // Ignored on purpose: session may already be gone.
    }
    setChatToken(null);
        setChatAuthorization(null);
    setIsReady(false);
    setMessages([]);
    messagesRef.current = [];
  }, [clearInterval]);

  // ── 1. Start the chat session on sign in ─────────────────────────────
  useEffect(() => {
    let active = true;
    const finSightJwt = getToken();

    const start = async () => {
      if (!user || !finSightJwt) {
        return;
      }

      try {
        setLoading(true);
        setError(null);
        let response;
        let lastError;

        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            response = await chatService.startSession(finSightJwt);
            lastError = null;
            break;
          } catch (attemptError) {
            lastError = attemptError;
            const status = attemptError?.response?.status;
            const isAuthFailure = status === 401 || status === 403;
            if (!active || isAuthFailure || attempt === 2) {
              break;
            }
            await new Promise((resolve) => setTimeout(resolve, 2500));
          }
        }

        if (lastError) {
          throw lastError;
        }

        const data = response?.data || response;
        const token = data?.chatToken;

        if (!active || !token) {
          return;
        }

        setChatToken(token);
        setChatAuthorization(token);
        setIsReady(true);

        // Auto-refresh every ~4 minutes while logged in so the
        // 5-minute chat token never silently dies.
        intervalRef.current = setInterval(async () => {
          try {
            const refresh = await chatService.refreshSession();
            const rData = refresh?.data || refresh;
            if (rData?.chatToken) {
              setChatToken(rData.chatToken);
              setChatAuthorization(rData.chatToken);
            }
          } catch {
            // Refresh failed: the session is dead, end it locally.
            if (active) {
              endSession();
            }
          }
        }, REFRESH_INTERVAL_MS);
      } catch (startError) {
        if (active) {
          setError(
            startError?.message || "Unable to start the chat session."
          );
          setIsReady(false);
          toast.error("Could not start the chat session.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    start();

    return () => {
      active = false;
      clearInterval();
    };
  }, [user, clearInterval, endSession]);

  // ── 2. End the chat session on logout / expiry ───────────────────────
  useEffect(() => {
    if (!user && chatToken) {
      endSession();
    }
  }, [user, chatToken, endSession]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const handleUnauthorized = () => {
      endSession();
      setError("Your chat session has expired. Please sign in again.");
      toast.error("Chat session expired");
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [endSession]);

  // ── 3. Send a message ────────────────────────────────────────────────
  const sendMessage = useCallback(
    async (content) => {
      if (!chatToken) {
        return null;
      }

      const userMessage = { role: "user", content };
      setLoading(true);
      setError(null);

      // Optimistically echo the user message.
      setMessages((previous) => [...previous, userMessage]);
      messagesRef.current = [...messagesRef.current, userMessage];

      try {
        const response = await chatService.sendMessage(messagesRef.current);
        const data = response?.data || response;
        const assistant =
          data?.message?.content ?? "I'm sorry, I couldn't process that.";

        setMessages((previous) => [
          ...previous,
          { role: "assistant", content: assistant },
        ]);
        messagesRef.current = [
          ...messagesRef.current,
          { role: "assistant", content: assistant },
        ];

        return assistant;
      } catch (sendError) {
        const message =
          sendError?.message || "Unable to send your message. Please try again.";
        setError(message);
        toast.error(message);
        setMessages((previous) => [
          ...previous,
          { role: "assistant", content: message },
        ]);
        messagesRef.current = [
          ...messagesRef.current,
          { role: "assistant", content: message },
        ];
        return null;
      } finally {
        setLoading(false);
      }
    },
    [chatToken]
  );

  return {
    chatToken,
    isReady,
    loading,
    error,
    messages,
    sendMessage,
    endSession,
  };
}

export default useChat;
