import { useCallback } from 'react';
import { MessageSquare, Plus, FileText, Home, ShoppingCart, Receipt, PanelLeftClose, PanelLeft } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { gradientPrimary } from '../../lib/glass';
import { useTransitionContext } from '../../lib/transition-context';
import { SessionList } from './SessionList';
import type { SessionSummary } from '../../hooks/use-session-manager';

const COLLAPSED_W = 0;
const EXPANDED_W = 280;

interface AppSidebarProps {
  className?: string;
  style?: React.CSSProperties;
  sessions: SessionSummary[];
  currentSessionId: string;
  onNewChat: () => void;
  onSwitchSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export function AppSidebar({
  className, style, sessions, currentSessionId,
  onNewChat, onSwitchSession, onDeleteSession, isOpen, onToggle,
}: AppSidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { navigateWithTransition } = useTransitionContext();

  const goHome = useCallback(() => navigateWithTransition('/'), [navigateWithTransition]);
  const goApp = useCallback(() => navigate('/app'), [navigate]);

  return (
    <>
      {/* Toggle button — always visible */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          className="fixed top-3 left-3 z-50 w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-white/10"
          style={{ color: 'var(--text-muted)' }}
        >
          <PanelLeft className="w-5 h-5" />
        </button>
      )}

      {/* Backdrop on mobile (optional, for desktop just slides) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ backgroundColor: 'rgba(0,0,0,0.3)' }}
          onClick={onToggle}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn('fixed top-0 left-0 h-full z-40 flex flex-col', className)}
        style={{
          width: isOpen ? EXPANDED_W : COLLAPSED_W,
          transition: 'width 300ms cubic-bezier(0.16, 1, 0.3, 1)',
          backgroundColor: 'var(--app-sidebar)',
          borderRight: isOpen ? '1px solid var(--panel-border)' : 'none',
          overflow: 'hidden',
          ...style,
        }}
      >
        {/* Header: brand + close */}
        <div className="flex items-center justify-between px-3 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold shrink-0', gradientPrimary)}>
              M
            </div>
            <span className="text-sm font-semibold truncate" style={{ color: 'var(--sidebar-text)' }}>
              MAI
            </span>
          </div>
          <button type="button" onClick={onToggle}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/10 shrink-0"
            style={{ color: 'var(--text-muted)' }}>
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat button */}
        <div className="px-3 pb-2 shrink-0">
          <button type="button" onClick={onNewChat}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all hover:bg-white/5"
            style={{ border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}>
            <Plus className="w-4 h-4" />
            <span>Cuộc trò chuyện mới</span>
          </button>
        </div>

        {/* Navigation section */}
        <div className="px-3 pb-1 shrink-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider px-2 pb-1 pt-2" style={{ color: 'var(--sidebar-text-muted)' }}>
            Menu
          </div>
          <nav className="space-y-0.5">
            <SidebarItem icon={<Home />} label="Trang chủ" active={location.pathname === '/'} onClick={goHome} />
            <SidebarItem icon={<MessageSquare />} label="Chat" active={location.pathname === '/app'} onClick={goApp} />
            <SidebarItem icon={<FileText />} label="Báo giá" onClick={() => {}} />
            <SidebarItem icon={<ShoppingCart />} label="Đơn hàng" onClick={() => {}} />
            <SidebarItem icon={<Receipt />} label="Hoá đơn" onClick={() => {}} />
          </nav>
        </div>

        {/* Divider */}
        <div className="mx-3 my-2" style={{ height: 1, backgroundColor: 'var(--panel-border)' }} />

        {/* Chat history section */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider px-2 pb-1" style={{ color: 'var(--sidebar-text-muted)' }}>
            Lịch sử ({sessions.length})
          </div>
          <SessionList
            sessions={sessions}
            currentSessionId={currentSessionId}
            onSwitch={onSwitchSession}
            onDelete={onDeleteSession}
          />
        </div>

        {/* User */}
        <div className="px-3 py-3 shrink-0" style={{ borderTop: '1px solid var(--panel-border)' }}>
          <div className="flex items-center gap-2.5 px-1">
            <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0', gradientPrimary)}>
              MC
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium truncate" style={{ color: 'var(--sidebar-text)' }}>MAI User</div>
              <div className="text-[10px] truncate" style={{ color: 'var(--sidebar-text-sec)' }}>user@mai.vn</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarItem({ icon, label, active, onClick }: {
  icon: React.ReactNode; label: string; active?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all',
        active ? 'bg-white/10' : 'hover:bg-white/5',
      )}
      style={{ color: active ? 'var(--text-primary)' : 'var(--sidebar-text)' }}>
      <span className="w-4 h-4 shrink-0 [&>svg]:w-4 [&>svg]:h-4">{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  );
}
