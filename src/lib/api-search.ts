import type { SearchResultGroup } from '../types/product';
import { api, ApiError } from './api-client';

export interface SearchResponse {
  results: SearchResultGroup[];
}

export interface UploadResponse {
  results: SearchResultGroup[];
  extracted: number;
  quantities?: Record<string, number>;
}

export async function searchProducts(
  queries: string[],
  signal?: AbortSignal,
): Promise<SearchResponse> {
  return api.post<SearchResponse>('/search', { queries }, signal);
}

export async function uploadFile(
  file: File,
  signal?: AbortSignal,
): Promise<UploadResponse> {
  const form = new FormData();
  form.append('file', file);

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: form,
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new ApiError(res.status, text);
  }
  return res.json();
}

export async function uploadImages(
  files: File[],
  signal?: AbortSignal,
): Promise<UploadResponse> {
  const form = new FormData();
  for (const f of files) form.append('files', f);

  const res = await fetch('/api/upload-images', {
    method: 'POST',
    body: form,
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new ApiError(res.status, text);
  }
  return res.json();
}
