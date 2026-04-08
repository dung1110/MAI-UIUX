import type { Message } from '../../types/chat';
import { cn } from '../../lib/utils';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: Message;
}

function StreamingCursor() {
  return (
    <span
      className="inline-block w-2 h-4 ml-0.5 animate-pulse rounded-sm align-middle"
      style={{
        background: 'linear-gradient(to bottom, var(--accent), var(--accent-hover, var(--accent)))',
      }}
    />
  );
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex mb-3', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'rounded-2xl px-4 py-3 text-sm leading-relaxed max-w-[82%]',
          isUser
            ? 'rounded-br-sm'
            : 'rounded-bl-sm',
        )}
        style={
          isUser
            ? {
                background: 'var(--chat-user-bg)',
                border: '1px solid var(--panel-border)',
                color: 'var(--text-primary)',
                boxShadow: '0 4px 20px -4px var(--shadow-color)',
              }
            : {
                backgroundColor: 'var(--chat-assistant-bg)',
                border: '1px solid var(--chat-assistant-border)',
                color: 'var(--text-secondary)',
                boxShadow: '0 4px 24px -8px var(--shadow-color)',
              }
        }
      >
        {isUser ? (
          <span className="whitespace-pre-wrap">{message.content}</span>
        ) : (
          <div>
            <MarkdownRenderer content={message.content} />
            {message.isStreaming && <StreamingCursor />}
          </div>
        )}
      </div>
    </div>
  );
}
