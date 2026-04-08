export function TypingIndicator() {
  return (
    <div className="flex justify-start mb-3">
      <div
        className="flex items-center gap-1 rounded-2xl rounded-bl-sm px-4 py-3"
        style={{
          backgroundColor: 'var(--chat-assistant-bg)',
          border: '1px solid var(--chat-assistant-border)',
        }}
      >
        <span className="typing-dot w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--text-muted)' }} />
        <span className="typing-dot w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--text-muted)', animationDelay: '0.15s' }} />
        <span className="typing-dot w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--text-muted)', animationDelay: '0.3s' }} />
        <style>{`
          .typing-dot {
            animation: typingBounce 1.2s ease-in-out infinite;
          }
          @keyframes typingBounce {
            0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
            30% { transform: translateY(-4px); opacity: 1; }
          }
        `}</style>
      </div>
    </div>
  );
}
