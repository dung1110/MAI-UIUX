import type { Session } from '../types/session';

const SESSIONS_KEY = 'bearing_chat_sessions';
const CURRENT_KEY = 'bearing_chat_current_session';
const MAX_SESSIONS = 50;

export function loadSessions(): Record<string, Session> {
  try {
    return JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function saveSession(session: Session): void {
  const sessions = loadSessions();
  sessions[session.id] = session;
  const pruned = pruneSessions(sessions);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(pruned));
}

export function deleteSessionFromStorage(id: string): void {
  const sessions = loadSessions();
  delete sessions[id];
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function getCurrentSessionId(): string | null {
  return localStorage.getItem(CURRENT_KEY);
}

export function setCurrentSessionId(id: string): void {
  localStorage.setItem(CURRENT_KEY, id);
}

function pruneSessions(sessions: Record<string, Session>): Record<string, Session> {
  const entries = Object.entries(sessions);
  if (entries.length <= MAX_SESSIONS) return sessions;

  // Sort by updatedAt descending, keep newest
  entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  return Object.fromEntries(entries.slice(0, MAX_SESSIONS));
}

export function createSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
}
