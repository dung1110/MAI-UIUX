import type { Message } from '../../types/chat';
import type { Product, ProductPanelItem } from '../../types/product';
import { MessageList } from '../chat/MessageList';
import { Composer } from '../chat/Composer';
import { AppearanceModal } from './AppearanceModal';
import { useTheme } from '../../lib/theme-context';
import { useState } from 'react';
import { MoreHorizontal, Users } from 'lucide-react';
import { gradientPrimary } from '../../lib/glass';

interface ChatColumnProps {
  className?: string;
  style?: React.CSSProperties;
  messages: Message[];
  isStreaming: boolean;
  selectedProducts: ProductPanelItem[];
  messageProducts?: Record<string, Product[]>;
  panelProducts?: ProductPanelItem[];
  onSendMessage: (text: string) => void;
  onDeselectProduct: (pn: string) => void;
  onFileUpload: (files: FileList) => void;
  onSelectProduct?: (pn: string) => void;
}

function GreetingState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6">
      <div
        className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 ${gradientPrimary}`}
        style={{ boxShadow: '0 8px 32px -8px var(--shadow-color)' }}
      >
        <Users className="w-7 h-7" style={{ color: 'var(--text-primary)' }} />
      </div>
      <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--greeting-text)' }}>
        Xin chào!
      </h2>
      <p className="text-sm max-w-xs leading-relaxed" style={{ color: 'var(--greeting-text-sec)' }}>
        Tìm kiếm sản phẩm, hỏi giá, kiểm tra tồn kho — tôi sẵn sàng hỗ trợ bạn.
      </p>
    </div>
  );
}

function ChatHeader({ onAppearanceClick }: { onAppearanceClick: () => void }) {
  return (
    <div
      className="flex items-center justify-between py-4 shrink-0"
      style={{
        backgroundColor: 'var(--col-header-bg)',
        borderBottom: '1px solid var(--panel-border)',
        paddingLeft: '3.5rem',
        paddingRight: '1.25rem',
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${gradientPrimary}`}
          style={{ boxShadow: '0 4px 20px -4px var(--shadow-color)' }}
        >
          <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>M</span>
        </div>
        <div>
          <div className="text-sm font-semibold leading-none" style={{ color: 'var(--text-primary)' }}>
            MAI Assistant
          </div>
          <div className="text-xs mt-1 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
            <span
              className="w-1.5 h-1.5 rounded-full inline-block animate-pulse"
              style={{ backgroundColor: 'var(--online-dot)' }}
            />
            Online
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onAppearanceClick}
        className="px-3.5 py-2 rounded-xl text-xs font-medium backdrop-blur-md transition-all duration-200 flex items-center gap-1.5"
        style={{
          backgroundColor: 'var(--btn-bg)',
          border: '1px solid var(--btn-border)',
          color: 'var(--btn-text)',
        }}
      >
        <span>Appearance</span>
        <MoreHorizontal className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ChatColumn({
  className,
  style,
  messages,
  isStreaming,
  selectedProducts,
  messageProducts,
  panelProducts,
  onSendMessage,
  onDeselectProduct,
  onFileUpload,
  onSelectProduct,
}: ChatColumnProps) {
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { setTheme } = useTheme();

  // Show typing indicator when streaming but no assistant message yet
  const lastMsg = messages[messages.length - 1];
  const showTyping = isStreaming && (!lastMsg || lastMsg.role !== 'assistant');

  return (
    <div
      className={`flex flex-col h-full ${className ?? ''}`}
      style={{ backgroundColor: 'var(--col-bg)', ...style }}
    >
      <ChatHeader onAppearanceClick={() => setAppearanceOpen(true)} />

      <AppearanceModal
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        onSave={(prefs) => setTheme(prefs)}
      />

      {messages.length === 0 && !showTyping ? (
        <GreetingState />
      ) : (
        <div className="flex-1 min-h-0 overflow-hidden">
          <MessageList
            messages={messages}
            showTyping={showTyping}
            messageProducts={messageProducts}
            panelProducts={panelProducts}
            onSelectProduct={onSelectProduct}
          />
        </div>
      )}

      <Composer
        onSubmit={onSendMessage}
        disabled={isStreaming}
        selectedProducts={selectedProducts}
        onDeselectProduct={onDeselectProduct}
        onFileUpload={onFileUpload}
      />
    </div>
  );
}
