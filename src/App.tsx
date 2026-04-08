import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState, useCallback, useRef } from 'react';
import { AppSidebar } from './components/shell/AppSidebar';
import { ChatColumn } from './components/shell/ChatColumn';
import { FeaturedColumn } from './components/shell/FeaturedColumn';
import { OrderModal } from './components/product/OrderModal';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { useToast } from './components/ui/Toast';
import MaiLandingPage from './pages/MaiLandingPage';
import { TransitionContext } from './lib/transition-context';
import { useChat } from './hooks/use-chat';
import { useProductPanel } from './hooks/use-product-panel';
import { useVendorCheck } from './hooks/use-vendor-check';
import { useSessionManager } from './hooks/use-session-manager';
import { buildProductContext } from './lib/product-context-builder';
import { executeActions } from './lib/action-executor';
import { uploadFile, uploadImages } from './lib/api-search';
import type { Product } from './types/product';
import type { UIAction } from './types/chat-action';
import { pendingUploadFiles, clearPendingFiles } from './pages/MaiLandingPage';

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [exiting, setExiting] = useState(false);
  const [composerStyle, setComposerStyle] = useState<React.CSSProperties>({});
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTabOverride, setActiveTabOverride] = useState<'products' | 'quote' | null>(null);
  const [messageProducts, setMessageProducts] = useState<Record<string, Product[]>>({});
  const initialQueryFired = useRef(false);
  const pendingQueryRef = useRef<string | null>(null);

  const productPanel = useProductPanel();
  const productsRef = useRef(productPanel.products);
  const quoteProductsRef = useRef(productPanel.quoteProducts);
  productsRef.current = productPanel.products;
  quoteProductsRef.current = productPanel.quoteProducts;

  // Exit animation
  const navigateHome = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    const el = document.querySelector('[data-composer]') as HTMLElement;
    if (el) {
      const r = el.getBoundingClientRect();
      const tw = Math.min(768, window.innerWidth - 48);
      const tl = (window.innerWidth - tw) / 2;
      const tt = window.innerHeight * 0.42;
      setComposerStyle({ position: 'fixed', left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 16, zIndex: 200, opacity: 1, transition: 'none' });
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const e = '1.3s cubic-bezier(0.4,0,0.2,1)';
        setComposerStyle({ position: 'fixed', left: tl, top: tt, width: tw, height: 120, borderRadius: 32, zIndex: 200, opacity: 1, transition: `left ${e},top ${e},width ${e},height ${e},border-radius ${e}` });
      }));
    }
    setTimeout(() => setComposerStyle(p => ({ ...p, opacity: 0, transition: 'opacity 0.5s ease' })), 1250);
    setTimeout(() => navigate('/', { replace: true }), 1750);
  }, [exiting, navigate]);

  // Tab override: only cleared when user manually clicks a tab (onTabChange)
  const setActiveTab = useCallback((tab: 'products' | 'quote') => {
    setActiveTabOverride(tab);
  }, []);

  const vendorCheck = useVendorCheck(productPanel.updateVendorResult);

  // Handle LLM actions from SSE — use refs to avoid stale closure
  const handleActions = useCallback((actions: UIAction[]) => {
    executeActions(actions, {
      products: productsRef.current,
      quoteProducts: quoteProductsRef.current,
      removeProduct: productPanel.removeProduct,
      updateQuantity: productPanel.updateQuantity,
      addToQuote: (pns) => {
        productPanel.addToQuote(pns);
        vendorCheck.checkVendors(pns);
      },
      selectProduct: productPanel.selectProduct,
      setActiveTab,
      navigateHome,
      toast,
    });
  }, [productPanel, vendorCheck, setActiveTab, navigateHome, toast]);

  // Handle search results with quantities + message product tracking
  const handleSearchResults = useCallback((results: Product[], quantities?: Record<string, number>, assistantMsgId?: string | null) => {
    productPanel.addSearchResults(results);

    // Track products per assistant message (for chat cards)
    if (assistantMsgId) {
      setMessageProducts(prev => ({
        ...prev,
        [assistantMsgId]: [...(prev[assistantMsgId] || []), ...results],
      }));
    }

    // Apply quantities from LLM extraction using functional updater to avoid stale closure
    if (quantities) {
      setTimeout(() => {
        productPanel.setProducts(prev => prev.map(p => {
          const qty = quantities[p.part_number];
          return qty != null ? { ...p, quantity: qty } : p;
        }));
      }, 50);
    }

    // Auto-switch to products tab only on first search (panel was empty)
    if (productPanel.products.length === 0) {
      setActiveTab('products');
    }
  }, [productPanel, setActiveTab]);

  const chat = useChat({
    onSearchResults: handleSearchResults,
    onActions: handleActions,
    buildProductContext: () =>
      buildProductContext(productPanel.products, productPanel.currentProductPn),
  });

  const sessionManager = useSessionManager({
    messages: chat.messages,
    products: productPanel.products,
    quoteProducts: productPanel.quoteProducts,
    currentProductPn: productPanel.currentProductPn,
    productSessionsRef: productPanel.productSessionsRef,
    setMessages: chat.setMessages,
    setProducts: productPanel.setProducts,
    setQuoteProducts: productPanel.setQuoteProducts,
    setCurrentProductPn: productPanel.setCurrentProductPn,
    resetProducts: productPanel.resetProducts,
  });

  // Clear messageProducts when messages are reset (session switch)
  useEffect(() => {
    if (chat.messages.length === 0) {
      setMessageProducts({});
    }
  }, [chat.messages.length]);

  // Phase 5: Landing → always new session (text or files)
  useEffect(() => {
    const state = location.state as { initialQuery?: string; initialFiles?: boolean } | null;
    if (!initialQueryFired.current && (state?.initialQuery || state?.initialFiles)) {
      initialQueryFired.current = true;
      navigate('/app', { replace: true, state: {} });
      sessionManager.createNewSession();

      if (state?.initialQuery) {
        pendingQueryRef.current = state.initialQuery;
      }
      if (state?.initialFiles && pendingUploadFiles.length > 0) {
        setIsUploading(true);
        setTimeout(() => {
          const dt = new DataTransfer();
          pendingUploadFiles.forEach(f => dt.items.add(f));
          handleFileUpload(dt.files);
          clearPendingFiles();
        }, 1000);
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fire pending query after session is ready
  useEffect(() => {
    if (pendingQueryRef.current && chat.messages.length === 0 && !chat.isStreaming) {
      const q = pendingQueryRef.current;
      pendingQueryRef.current = null;
      setTimeout(() => chat.sendMessage(q), 50);
    }
  }, [chat.messages.length, chat.isStreaming]); // eslint-disable-line react-hooks/exhaustive-deps

  // Context switching
  const handleSelectProduct = useCallback(
    (pn: string) => productPanel.selectProduct(pn),
    [productPanel],
  );

  const handleDeselectProduct = useCallback((pn: string) => {
    productPanel.selectProduct(pn);
  }, [productPanel]);

  // Quote flow: selected products → quote tab + vendor check
  const handleGetQuote = useCallback(() => {
    const selected = productPanel.products.filter(p => p.selected);
    if (selected.length === 0) return;
    productPanel.addToQuote(selected.map(p => p.part_number));
    vendorCheck.checkVendors(selected.map(p => p.part_number));
  }, [productPanel, vendorCheck]);

  // Send message — no regex, just send to LLM
  const handleSendMessage = useCallback((text: string) => {
    chat.sendMessage(text);
  }, [chat]);

  // File upload with LLM extraction quantities
  const handleFileUpload = useCallback(async (files: FileList) => {
    setIsUploading(true);
    const names = Array.from(files).map(f => f.name).join(', ');
    const loadingId = `file-loading-${Date.now()}`;

    chat.setMessages(prev => [
      ...prev,
      { id: `file-${Date.now()}`, role: 'user' as const, content: `📎 ${names}`, createdAt: new Date() },
      { id: loadingId, role: 'assistant' as const, content: `⏳ Đang xử lý file **${names}**...`, createdAt: new Date(), isStreaming: true },
    ]);

    try {
      const file = files[0];
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      let results: Product[] = [];
      let summary = '';
      let quantities: Record<string, number> | undefined;

      if (['xlsx', 'pdf'].includes(ext)) {
        if (file.size > 10 * 1024 * 1024) { toast('File quá lớn (tối đa 10MB)', 'error'); return; }
        const data = await uploadFile(file);
        results = data.results.flatMap(g => g.matches ?? []);
        quantities = data.quantities;
        summary = `Đã xử lý **${file.name}**: tìm thấy ${data.extracted} truy vấn → **${results.length} sản phẩm**`;
      } else if (['png', 'jpg', 'jpeg'].includes(ext)) {
        for (const f of Array.from(files)) { if (f.size > 5 * 1024 * 1024) { toast(`Ảnh quá lớn`, 'error'); return; } }
        const data = await uploadImages(Array.from(files));
        results = data.results.flatMap(g => g.matches ?? []);
        quantities = data.quantities;
        summary = `Đã xử lý ${files.length} ảnh: **${results.length} sản phẩm**`;
      }

      if (results.length === 0) summary += '\n\nKhông tìm thấy sản phẩm nào trong file. Hãy thử mô tả sản phẩm cần tìm.';

      chat.setMessages(prev => prev.map(m =>
        m.id === loadingId ? { ...m, content: summary, isStreaming: false } : m,
      ));

      if (results.length > 0) {
        productPanel.addSearchResults(results);
        // Track products for chat cards
        setMessageProducts(prev => ({
          ...prev,
          [loadingId]: results,
        }));
        // Apply quantities from LLM extraction using functional updater
        if (quantities) {
          setTimeout(() => {
            productPanel.setProducts(prev => prev.map(p => {
              const qty = quantities![p.part_number];
              return qty != null ? { ...p, quantity: qty } : p;
            }));
          }, 50);
        }
      }
    } catch (e: unknown) {
      chat.setMessages(prev => prev.map(m =>
        m.id === loadingId
          ? { ...m, content: `❌ Lỗi xử lý file: ${(e as Error).message}`, isStreaming: false }
          : m,
      ));
    } finally {
      setIsUploading(false);
    }
  }, [productPanel, toast, chat]);

  const selectedProducts = productPanel.products.filter(p => p.selected);
  const confirmedProducts = [...productPanel.products, ...productPanel.quoteProducts].filter(p => p.status === 'confirmed');

  const sidebarW = sidebarOpen ? 280 : 0;

  return (
    <TransitionContext.Provider value={{ exiting, navigateWithTransition: navigateHome }}>
      <div className="relative h-dvh w-full" style={{ background: '#0b1223' }}>
        <AppSidebar
          sessions={sessionManager.sessions} currentSessionId={sessionManager.currentSessionId}
          onNewChat={sessionManager.createNewSession} onSwitchSession={sessionManager.switchSession}
          onDeleteSession={sessionManager.deleteSession}
          isOpen={sidebarOpen} onToggle={() => setSidebarOpen(p => !p)} />

        <div
          className="absolute top-0 right-0 bottom-0 z-10 flex h-dvh min-h-0 overflow-hidden"
          style={{
            left: sidebarW,
            transition: 'left 300ms cubic-bezier(0.16, 1, 0.3, 1)',
            color: 'var(--text-primary)',
            opacity: exiting ? 0 : 1,
            transitionProperty: 'left, opacity',
            pointerEvents: exiting ? 'none' : 'auto',
          }}
        >
          <ErrorBoundary>
            <ChatColumn className="flex-1 min-w-0"
              style={{ borderRight: '1px solid var(--panel-border)' }}
              messages={chat.messages} isStreaming={chat.isStreaming} selectedProducts={selectedProducts}
              messageProducts={messageProducts}
              panelProducts={productPanel.products}
              onSendMessage={handleSendMessage} onDeselectProduct={handleDeselectProduct}
              onFileUpload={handleFileUpload}
              onSelectProduct={handleSelectProduct} />
          </ErrorBoundary>

          <ErrorBoundary>
            <FeaturedColumn className="flex-1 min-w-0"
              products={productPanel.products} quoteProducts={productPanel.quoteProducts}
              currentProductPn={productPanel.currentProductPn}
              isCheckingVendors={vendorCheck.isChecking}
              isSearching={(chat.isStreaming || isUploading) && productPanel.products.length === 0}
              onSelectProduct={handleSelectProduct} onRemoveProduct={productPanel.removeProduct}
              onQuantityChange={productPanel.updateQuantity}
              onSelectAll={productPanel.selectAllProducts} onGetQuote={handleGetQuote}
              onRemoveFromQuote={productPanel.removeFromQuote}
              onConfirmProduct={productPanel.confirmProduct} onOrder={() => setOrderModalOpen(true)}
              activeTabOverride={activeTabOverride}
              onTabChange={() => setActiveTabOverride(null)} />
          </ErrorBoundary>
        </div>

        {exiting && composerStyle.position && (
          <div style={{ ...composerStyle, overflow: 'hidden' }}>
            <div className="flex h-full items-center border border-white/[0.07] bg-[#0e1829] px-4" style={{ borderRadius: 'inherit' }}>
              <div className="text-sm text-slate-400">Nhập yêu cầu của bạn...</div>
            </div>
          </div>
        )}

        {orderModalOpen && confirmedProducts.length > 0 && (
          <OrderModal products={confirmedProducts} onClose={() => setOrderModalOpen(false)}
            onConfirmed={() => { setOrderModalOpen(false); toast('Đơn hàng đã lưu!', 'success'); }} />
        )}
      </div>
    </TransitionContext.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MaiLandingPage />} />
        <Route path="/app" element={<AppShell />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
