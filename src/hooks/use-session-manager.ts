import { useState, useCallback, useEffect, useRef } from 'react';
import type { Session } from '../types/session';
import type { Message } from '../types/chat';
import type { ProductPanelItem } from '../types/product';
import {
  loadSessions,
  saveSession,
  deleteSessionFromStorage,
  getCurrentSessionId,
  setCurrentSessionId,
  createSessionId,
} from '../lib/session-storage';

export interface SessionSummary {
  id: string;
  title: string;
  updatedAt: number;
}

interface UseSessionManagerReturn {
  sessions: SessionSummary[];
  currentSessionId: string;
  createNewSession: () => void;
  switchSession: (id: string) => void;
  deleteSession: (id: string) => void;
  saveCurrentState: () => void;
}

interface SessionManagerDeps {
  messages: Message[];
  products: ProductPanelItem[];
  quoteProducts: ProductPanelItem[];
  currentProductPn: string | null;
  productSessionsRef: React.MutableRefObject<Record<string, { messages: Message[] }>>;
  setMessages: (msgs: Message[]) => void;
  setProducts: (products: ProductPanelItem[]) => void;
  setQuoteProducts: (products: ProductPanelItem[]) => void;
  setCurrentProductPn: (pn: string | null) => void;
  resetProducts: () => void;
}

function sessionTitle(messages: Message[]): string {
  const first = messages.find(m => m.role === 'user');
  if (!first) return 'New Chat';
  return first.content.length > 50
    ? first.content.substring(0, 50) + '...'
    : first.content;
}

export function useSessionManager(deps: SessionManagerDeps): UseSessionManagerReturn {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [currentSessionId, setCurrentId] = useState<string>('');
  const depsRef = useRef(deps);
  depsRef.current = deps;

  // Initialize: load sessions + restore or create
  useEffect(() => {
    const allSessions = loadSessions();
    const summaries = Object.values(allSessions)
      .map(s => ({ id: s.id, title: s.title, updatedAt: s.updatedAt }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    setSessions(summaries);

    const savedId = getCurrentSessionId();
    if (savedId && allSessions[savedId]) {
      const session = allSessions[savedId];
      setCurrentId(savedId);
      deps.setMessages(session.messages.map(m => ({
        ...m,
        createdAt: new Date(m.createdAt),
      })));
      deps.setProducts(session.products);
      deps.setQuoteProducts(session.quoteProducts ?? []);
      deps.setCurrentProductPn(session.currentProductPn);
      deps.productSessionsRef.current = session.productSessions ?? {};
    } else {
      const newId = createSessionId();
      setCurrentId(newId);
      setCurrentSessionId(newId);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced auto-save (2s to avoid jank during SSE streaming)
  useEffect(() => {
    if (!currentSessionId) return;
    const timer = setTimeout(() => {
      saveCurrentStateInner();
    }, 2000);
    return () => clearTimeout(timer);
  }, [deps.messages.length, deps.products.length, currentSessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveCurrentStateInner = useCallback(() => {
    if (!currentSessionId) return;
    const d = depsRef.current;
    const session: Session = {
      id: currentSessionId,
      title: sessionTitle(d.messages),
      messages: d.messages,
      products: d.products,
      quoteProducts: d.quoteProducts ?? [],
      productSessions: { ...d.productSessionsRef.current },
      currentProductPn: d.currentProductPn,
      createdAt: 0, // will be set on first save
      updatedAt: Date.now(),
    };

    // Preserve createdAt
    const existing = loadSessions();
    if (existing[currentSessionId]) {
      session.createdAt = existing[currentSessionId].createdAt;
    } else {
      session.createdAt = Date.now();
    }

    saveSession(session);
    setCurrentSessionId(currentSessionId);

    // Update summaries
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== currentSessionId);
      return [{ id: session.id, title: session.title, updatedAt: session.updatedAt }, ...filtered];
    });
  }, [currentSessionId]);

  const createNewSession = useCallback(() => {
    // Save current first
    saveCurrentStateInner();

    const newId = createSessionId();
    setCurrentId(newId);
    setCurrentSessionId(newId);
    depsRef.current.setMessages([]);
    depsRef.current.resetProducts();
  }, [saveCurrentStateInner]);

  const switchSession = useCallback((id: string) => {
    if (id === currentSessionId) return;

    // Save current
    saveCurrentStateInner();

    const allSessions = loadSessions();
    const target = allSessions[id];
    if (!target) return;

    setCurrentId(id);
    setCurrentSessionId(id);
    depsRef.current.setMessages(target.messages.map(m => ({
      ...m,
      createdAt: new Date(m.createdAt),
    })));
    depsRef.current.setProducts(target.products);
    depsRef.current.setQuoteProducts(target.quoteProducts ?? []);
    depsRef.current.setCurrentProductPn(target.currentProductPn);
    depsRef.current.productSessionsRef.current = target.productSessions ?? {};
  }, [currentSessionId, saveCurrentStateInner]);

  const deleteSession = useCallback((id: string) => {
    deleteSessionFromStorage(id);
    setSessions(prev => prev.filter(s => s.id !== id));

    if (id === currentSessionId) {
      // Create new session
      const newId = createSessionId();
      setCurrentId(newId);
      setCurrentSessionId(newId);
      depsRef.current.setMessages([]);
      depsRef.current.resetProducts();
    }
  }, [currentSessionId]);

  // Save on tab close
  useEffect(() => {
    const handler = () => saveCurrentStateInner();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [saveCurrentStateInner]);

  return {
    sessions,
    currentSessionId,
    createNewSession,
    switchSession,
    deleteSession,
    saveCurrentState: saveCurrentStateInner,
  };
}
