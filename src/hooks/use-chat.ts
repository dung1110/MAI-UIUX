import { useState, useCallback, useRef } from 'react';
import type { Message } from '../types/chat';
import type { Product } from '../types/product';
import type { UIAction } from '../types/chat-action';
import { streamChat } from '../lib/api-chat';

let _msgId = 0;
function nextId() {
  return `msg-${Date.now()}-${++_msgId}`;
}

export interface UseChatOptions {
  onSearchResults: (results: Product[], quantities?: Record<string, number>, assistantMsgId?: string | null) => void;
  onActions: (actions: UIAction[]) => void;
  buildProductContext: () => string;
}

export function useChat(options: UseChatOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<Message[]>(messages);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  // Keep ref in sync
  messagesRef.current = messages;

  const sendMessage = useCallback(async (text: string) => {
    const userMsg: Message = {
      id: nextId(),
      role: 'user',
      content: text,
      createdAt: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsStreaming(true);

    // Abort any existing stream
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let assistantContent = '';
    const assistantId = nextId();

    // Build API payload from current messages + new user message
    const allMsgs = [...messagesRef.current, userMsg];
    const trimmed = allMsgs
      .slice(-30)
      .map(m => ({ role: m.role, content: m.content }));

    try {
      await streamChat(
        trimmed,
        optionsRef.current.buildProductContext(),
        (event) => {
          if (event.type === 'text') {
            assistantContent += event.content;
            setMessages(p => {
              const last = p[p.length - 1];
              if (last?.id === assistantId) {
                return [...p.slice(0, -1), { ...last, content: assistantContent }];
              }
              return [
                ...p,
                {
                  id: assistantId,
                  role: 'assistant' as const,
                  content: assistantContent,
                  createdAt: new Date(),
                  isStreaming: true,
                },
              ];
            });
          } else if (event.type === 'search_results') {
            optionsRef.current.onSearchResults(event.results, event.quantities, assistantId);
          } else if (event.type === 'actions') {
            optionsRef.current.onActions(event.actions);
          } else if (event.type === 'error') {
            setMessages(p => [
              ...p,
              {
                id: nextId(),
                role: 'assistant',
                content: `Error: ${event.message}`,
                createdAt: new Date(),
              },
            ]);
          } else if (event.type === 'done') {
            setMessages(p =>
              p.map(m => (m.id === assistantId ? { ...m, isStreaming: false } : m)),
            );
          }
        },
        controller.signal,
      );
    } catch (e: unknown) {
      if ((e as Error).name !== 'AbortError') {
        setMessages(p => [
          ...p,
          {
            id: nextId(),
            role: 'assistant',
            content: `Network error: ${(e as Error).message}`,
            createdAt: new Date(),
          },
        ]);
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, []);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  const setMessagesDirectly = useCallback(
    (msgs: Message[] | ((prev: Message[]) => Message[])) => {
      if (typeof msgs === 'function') {
        setMessages(msgs);
      } else {
        setMessages(msgs);
      }
    }, []);


  return { messages, sendMessage, isStreaming, abort, setMessages: setMessagesDirectly };
}
