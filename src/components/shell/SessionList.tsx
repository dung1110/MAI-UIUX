import { Trash2 } from 'lucide-react';
import type { SessionSummary } from '../../hooks/use-session-manager';

interface SessionListProps {
  sessions: SessionSummary[];
  currentSessionId: string;
  onSwitch: (id: string) => void;
  onDelete: (id: string) => void;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins}m trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h trước`;
  const days = Math.floor(hours / 24);
  return `${days}d trước`;
}

export function SessionList({ sessions, currentSessionId, onSwitch, onDelete }: SessionListProps) {
  if (sessions.length === 0) return null;

  return (
    <div className="space-y-0.5">
      {sessions.map(s => {
        const active = s.id === currentSessionId;
        return (
          <div
            key={s.id}
            className="group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-all duration-150"
            style={{
              backgroundColor: active ? 'var(--app-sidebar-active)' : 'transparent',
            }}
            onClick={() => onSwitch(s.id)}
            onMouseEnter={e => {
              if (!active) (e.currentTarget.style.backgroundColor = 'var(--btn-hover-bg)');
            }}
            onMouseLeave={e => {
              if (!active) (e.currentTarget.style.backgroundColor = 'transparent');
            }}
          >
            <div className="flex-1 min-w-0">
              <div
                className="text-xs font-medium truncate"
                style={{ color: active ? 'var(--text-primary)' : 'var(--sidebar-text)' }}
              >
                {s.title || 'New Chat'}
              </div>
              <div className="text-[10px]" style={{ color: 'var(--sidebar-text-muted)' }}>
                {timeAgo(s.updatedAt)}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(s.id);
              }}
              className="shrink-0 w-5 h-5 rounded flex items-center justify-center opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity"
              style={{ color: 'var(--text-muted)' }}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
