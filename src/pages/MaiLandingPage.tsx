import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PanelLeft, PanelLeftClose, MessageSquare } from 'lucide-react';
import { LandingAtmosphere } from '../components/landing/LandingAtmosphere';
import { HorizonSphere } from '../components/landing/HorizonSphere';
import { LandingNavbar } from '../components/landing/LandingNavbar';
import { HeroSection } from '../components/landing/HeroSection';
import { WorkflowAnimation } from '../components/landing/WorkflowAnimation';
import { loadSessions } from '../lib/session-storage';
import { gradientPrimary } from '../lib/glass';

type Phase = 'idle' | 'fadeOut' | 'morph' | 'done';

// Sidebar width used for layout calculations
const SIDEBAR_WIDTH = 56;

// Global ref to pass files between landing and app (can't serialize File in router state)
// eslint-disable-next-line react-refresh/only-export-components
export let pendingUploadFiles: File[] = [];
export function clearPendingFiles() { pendingUploadFiles = []; }

export default function MaiLandingPage() {
  const [promptValue, setPromptValue] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const inputCardRef = useRef<HTMLDivElement>(null);
  const [flipStyle, setFlipStyle] = useState<React.CSSProperties>({});
  const navigate = useNavigate();

  const handleSubmit = useCallback(() => {
    if (!promptValue.trim() || phase !== 'idle') return;

    const el = inputCardRef.current;
    if (!el) return;

    // FLIP: First — capture current position
    const first = el.getBoundingClientRect();

    // Target: match exact user bubble in app — right-aligned, auto-ish width
    const chatWidth = (window.innerWidth - SIDEBAR_WIDTH) / 2;
    // Estimate bubble width: ~8px per char + 32px padding, capped at 82% of chat
    const textW = Math.min(promptValue.length * 9 + 32, chatWidth * 0.82);
    const bubbleW = Math.max(textW, 120); // minimum 120px
    const bubbleH = 44; // px-4 py-3 single line = ~44px
    const bubbleL = SIDEBAR_WIDTH + chatWidth - bubbleW - 16; // right-aligned, 16px from right edge
    const bubbleT = 80 + 70 + 24; // header(80) + assistant msg(~70) + gap(24)

    const moveEase = '1.4s cubic-bezier(0.4, 0, 0.2, 1)';

    // Step 1: freeze input at current position, start fading landing
    setFlipStyle({
      position: 'fixed',
      left: first.left,
      top: first.top,
      width: first.width,
      height: first.height,
      borderRadius: 32,
      zIndex: 100,
      opacity: 1,
      transition: 'none',
    });
    setPhase('fadeOut'); // landing starts fading, no skeleton yet

    // Step 2: after 0.3s, start moving input toward bubble position
    setTimeout(() => {
      setFlipStyle({
        position: 'fixed',
        left: bubbleL,
        top: bubbleT,
        width: bubbleW,
        height: bubbleH,
        borderRadius: '16px 16px 4px 16px',
        zIndex: 100,
        opacity: 1,
        transition: `left ${moveEase}, top ${moveEase}, width ${moveEase}, height ${moveEase}, border-radius ${moveEase}`,
      });
    }, 300);

    // Step 3: after landing is mostly gone, show skeleton
    setTimeout(() => {
      setPhase('morph');
    }, 800);

    // Step 4: navigate when input arrives
    setTimeout(() => {
      setPhase('done');
      navigate('/app', { state: { initialQuery: promptValue.trim() } });
    }, 1800);
  }, [promptValue, phase, navigate]);

  const handleFileUpload = useCallback((files: File[]) => {
    if (phase !== 'idle') return;
    pendingUploadFiles = files;

    // Fade out landing (same as text submit but without FLIP)
    setPhase('fadeOut');
    setTimeout(() => setPhase('morph'), 800);
    setTimeout(() => {
      setPhase('done');
      navigate('/app', { state: { initialFiles: true } });
    }, 1400);
  }, [phase, navigate]);

  const animating = phase !== 'idle';
  const showSkeleton = phase === 'morph' || phase === 'done';

  return (
    <div className="relative min-h-dvh bg-[#0b1223] text-slate-100">
      {/* Sidebar toggle */}
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="fixed top-4 left-4 z-50 w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:bg-white/10"
        style={{ color: 'rgba(255,255,255,0.5)' }}
        title="Lịch sử chat"
      >
        <PanelLeft className="w-5 h-5" />
      </button>

      {/* Landing sidebar overlay */}
      {sidebarOpen && <LandingSidebar onClose={() => setSidebarOpen(false)} />}

      <LandingAtmosphere />
      <HorizonSphere />

      {/* Landing content — fades out on submit */}
      <div
        className="relative z-10 flex min-h-dvh flex-col"
        style={{
          opacity: animating ? 0 : 1,
          transform: animating ? 'translateY(-20px)' : 'none',
          transition: 'opacity 0.7s ease, transform 0.8s ease',
          pointerEvents: animating ? 'none' : 'auto',
        }}
      >
        <LandingNavbar />
        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-24 pt-8 md:px-8 md:pb-32 md:pt-12">
          <HeroSection
            suggestionValue={promptValue}
            onSuggestionChange={setPromptValue}
            onSubmit={handleSubmit}
            onFileUpload={handleFileUpload}
            inputCardRef={inputCardRef}
          />
          <WorkflowAnimation className="mt-20 w-full max-w-4xl px-4" />
        </main>
      </div>

      {/* Floating card — morphs from input into user message bubble */}
      {animating && (
        <div style={{ ...flipStyle, overflow: 'hidden' }}>
          <div
            className="flex h-full items-center px-4"
            style={{
              borderRadius: 'inherit',
              background: 'linear-gradient(135deg, #1e3a5f, #162d4a)',
              border: '1px solid rgba(59,130,246,0.10)',
            }}
          >
            <div className="w-full truncate text-sm text-slate-100">
              {promptValue}
            </div>
          </div>
        </div>
      )}

      {/* App shell skeleton — only appears after landing has faded */}
      {showSkeleton && <AppSkeleton phase={phase} query={promptValue} />}
    </div>
  );
}

/* ── App skeleton overlay ──────────────────────────────────────────────────── */

function AppSkeleton({ phase: _phase, query: _query }: { phase: Phase; query: string }) {
  return (
    <div
      className="fixed inset-0 z-40"
      style={{
        background: '#0b1223',
        opacity: 1,
        animation: 'skFadeIn 0.4s ease both',
      }}
    >
      <style>{`
        @keyframes skFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes skSlideIn { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes skFadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      {/* Sidebar */}
      <div
        className="absolute left-0 top-0 h-full flex flex-col items-center pt-4"
        style={{
          width: 56,
          background: 'rgba(8,14,30,0.92)',
          borderRight: '1px solid rgba(59,130,246,0.10)',
          animation: 'skSlideIn 0.5s cubic-bezier(0.22,1,0.36,1) 0.1s both',
        }}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] text-sm font-bold text-white">
          M
        </div>
      </div>

      {/* Chat column */}
      <div
        className="absolute top-0 h-full flex flex-col"
        style={{
          left: 56,
          width: 'calc(50% - 28px)',
          borderRight: '1px solid rgba(59,130,246,0.08)',
          animation: 'skFadeUp 0.5s ease 0.15s both',
        }}
      >
        {/* Chat header */}
        <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: '1px solid rgba(59,130,246,0.08)', background: 'rgba(11,18,35,0.8)' }}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8]">
            <span className="text-sm font-bold text-white">M</span>
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-100">MAI Assistant</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
              Online
            </div>
          </div>
        </div>

        {/* User message space — floating card lands here */}
      </div>

      {/* Products column — spinner */}
      <div
        className="absolute top-0 right-0 h-full flex flex-col"
        style={{
          left: 'calc(50% + 28px)',
          animation: 'skFadeUp 0.5s ease 0.3s both',
        }}
      >
        <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: '1px solid rgba(59,130,246,0.08)', background: 'rgba(11,18,35,0.8)' }}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#2563eb] to-[#1d4ed8]">
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="text-sm font-semibold text-slate-100">Đang tìm kiếm...</div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="relative h-12 w-12" style={{ animation: 'skFadeIn 0.4s ease 0.5s both' }}>
            <div className="absolute inset-0 rounded-full border-2 border-blue-500/15" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500" style={{ animation: 'mSpin 0.8s linear infinite' }} />
          </div>
          <p className="text-sm text-slate-400" style={{ animation: 'skFadeIn 0.4s ease 0.6s both' }}>
            Đang quét 500+ nhà cung cấp...
          </p>
        </div>
      </div>

      <style>{`@keyframes mSpin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

/* ── Landing sidebar — shows chat history ──────────────────────────────────── */

function LandingSidebar({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const sessions = Object.values(loadSessions())
    .map(s => ({ id: s.id, title: s.title, updatedAt: s.updatedAt }))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  function timeAgo(ts: number) {
    const mins = Math.floor((Date.now() - ts) / 60000);
    if (mins < 1) return 'Vừa xong';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  }

  return (
    <>
      <div className="fixed inset-0 z-[60]" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} onClick={onClose} />
      <div
        className="fixed top-0 left-0 h-full z-[70] flex flex-col"
        style={{
          width: 280,
          backgroundColor: 'var(--app-sidebar, #0a1628)',
          borderRight: '1px solid rgba(59,130,246,0.1)',
          animation: 'slideInSidebar 0.25s ease',
        }}
      >
        <style>{`@keyframes slideInSidebar { from { transform: translateX(-100%) } to { transform: translateX(0) } }`}</style>

        <div className="flex items-center justify-between px-3 py-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold ${gradientPrimary}`}>M</div>
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary, #e2e8f0)' }}>MAI</span>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white/10" style={{ color: 'rgba(255,255,255,0.5)' }}>
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 pb-3">
          <button
            onClick={() => { onClose(); navigate('/app', { state: {} }); }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium hover:bg-white/5"
            style={{ border: '1px solid rgba(59,130,246,0.15)', color: 'var(--text-primary, #e2e8f0)' }}
          >
            <MessageSquare className="w-4 h-4" /> Cuộc trò chuyện mới
          </button>
        </div>

        <div className="px-3 pb-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider px-2 pb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Lịch sử ({sessions.length})
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3">
          {sessions.map(s => (
            <button
              key={s.id}
              onClick={() => { onClose(); navigate('/app'); }}
              className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium truncate" style={{ color: 'var(--text-primary, #e2e8f0)' }}>
                  {s.title || 'New Chat'}
                </div>
                <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{timeAgo(s.updatedAt)}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
