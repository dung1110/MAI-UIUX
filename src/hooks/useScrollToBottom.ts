import { useCallback, useState } from 'react';

export function useScrollToBottom(ref: React.RefObject<HTMLDivElement>) {
  const [isNearBottom, setIsNearBottom] = useState(true);

  const handleScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const threshold = 100;
    const nearBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
    setIsNearBottom(nearBottom);
  }, [ref]);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = 'smooth') => {
      ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior });
    },
    [ref],
  );

  return { isNearBottom, scrollToBottom, handleScroll };
}
