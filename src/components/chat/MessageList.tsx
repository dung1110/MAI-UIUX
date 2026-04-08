import { useEffect, useRef } from 'react';
import type { Message } from '../../types/chat';
import type { Product, ProductPanelItem } from '../../types/product';
import { MessageBubble } from './MessageBubble';
import { ChatProductCards } from './ChatProductCards';
import { TypingIndicator } from './TypingIndicator';
import { useScrollToBottom } from '../../hooks/useScrollToBottom';
import { ScrollToBottomButton } from './ScrollToBottomButton';

interface MessageListProps {
  messages: Message[];
  showTyping?: boolean;
  messageProducts?: Record<string, Product[]>;
  panelProducts?: ProductPanelItem[];
  onSelectProduct?: (pn: string) => void;
}

export function MessageList({
  messages,
  showTyping,
  messageProducts,
  panelProducts,
  onSelectProduct,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isNearBottom, scrollToBottom, handleScroll } = useScrollToBottom(containerRef);

  useEffect(() => {
    if (isNearBottom) {
      scrollToBottom('smooth');
    }
  }, [messages, showTyping, isNearBottom, scrollToBottom]);

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="h-full overflow-y-auto px-4 py-6"
    >
      <div className="max-w-full space-y-2">
        {messages.map((msg) => (
          <div key={msg.id}>
            <MessageBubble message={msg} />
            {msg.role === 'assistant' &&
              messageProducts?.[msg.id] &&
              messageProducts[msg.id].length > 0 &&
              panelProducts &&
              onSelectProduct && (
                <ChatProductCards
                  products={messageProducts[msg.id]}
                  panelProducts={panelProducts}
                  onSelect={onSelectProduct}
                />
              )}
          </div>
        ))}
        {showTyping && <TypingIndicator />}
      </div>
      <div className="h-px" />
      <ScrollToBottomButton isNearBottom={isNearBottom} onClick={() => scrollToBottom()} />
    </div>
  );
}
