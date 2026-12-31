import { useEffect } from 'react';
import { applyPageMeta, type PageMeta } from '../lib/meta.ts';

export function usePageMeta({ title, description, canonical }: PageMeta = {}): void {
  useEffect(() => {
    applyPageMeta({ title, description, canonical });
  }, [title, description, canonical]);
}
