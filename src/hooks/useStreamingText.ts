import { useCallback, useRef, useState } from 'react';

export function useStreamingText(initialText = '') {
  const [content, setContent] = useState(initialText);
  const contentRef = useRef(initialText);

  const appendChunk = useCallback((chunk: string) => {
    contentRef.current += chunk;
    setContent(contentRef.current);
  }, []);

  const reset = useCallback(() => {
    contentRef.current = '';
    setContent('');
  }, []);

  return { content, appendChunk, reset };
}
