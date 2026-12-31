import { useEffect, useState } from 'react';
import type { SlideTheme } from './data/themes';
import { renderDiagram } from './utils/mermaid';
import { composeSlide, type Slide } from './utils/slide';

interface RenderResult {
  code: string;
  theme: SlideTheme;
  title?: string;
  slide: Slide | null;
  error: string | null;
}

export interface DiagramRender {
  slide: Slide | null;
  error: string | null;
  isCurrent: boolean;
}

export function useDiagramRender(code: string, theme: SlideTheme, title?: string): DiagramRender {
  const [result, setResult] = useState<RenderResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const slide = composeSlide(await renderDiagram(code, theme), theme, title);
        if (!cancelled) setResult({ code, theme, title, slide, error: null });
      } catch (reason) {
        const error = reason instanceof Error ? reason.message : String(reason);
        if (!cancelled) setResult({ code, theme, title, slide: null, error });
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, theme, title]);

  const isCurrent = result?.code === code && result.theme === theme && result.title === title;
  return {
    slide: isCurrent ? result.slide : null,
    error: isCurrent ? result.error : null,
    isCurrent: Boolean(isCurrent && result.slide && !result.error),
  };
}
