import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateDiagram } from '../utils/ai';
import { parseError } from '../utils/mermaid';

vi.mock('../utils/mermaid', () => ({ parseError: vi.fn() }));

const request = (signal = new AbortController().signal) => ({
  prompt: 'Draw a small service flow',
  signal,
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

beforeEach(() => {
  vi.mocked(parseError).mockReset().mockResolvedValue(null);
});

describe('single-prompt generation', () => {
  it('sends one prompt and returns Mermaid code from the API', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      expect(JSON.parse(String(init.body))).toEqual({ prompt: 'Draw a small service flow' });
      return new Response(JSON.stringify({ code: '```mermaid\nflowchart LR\n A --> B\n```' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(generateDiagram(request())).resolves.toEqual({ code: 'flowchart LR\n A --> B\n' });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('accepts and returns an optional diagram title', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      title: 'RAG pipeline',
      code: 'flowchart LR\n A --> B',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })));

    await expect(generateDiagram(request())).resolves.toEqual({
      title: 'RAG pipeline',
      code: 'flowchart LR\n A --> B\n',
    });
  });

  it('keeps the existing title on a style-only follow-up', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      expect(JSON.parse(String(init.body))).toMatchObject({
        prompt: 'i want it very colorful',
        currentTitle: 'RAG Pipeline',
      });
      return new Response(JSON.stringify({
        title: 'Colorful RAG Pipeline',
        code: 'flowchart LR\n A --> B',
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetch);

    await expect(generateDiagram({
      prompt: 'i want it very colorful',
      currentTitle: 'RAG Pipeline',
      currentCode: 'flowchart LR\n A --> B',
      signal: new AbortController().signal,
    })).resolves.toMatchObject({ title: 'RAG Pipeline' });
  });

  it.each([
    ['Draw a horizontal RAG pipeline', 'Horizontal RAG Pipeline', 'RAG Pipeline'],
    ['Create a colorful RAG pipeline', 'Colorful RAG Pipeline', 'RAG Pipeline'],
    ['Draw a Clean Architecture diagram', 'Clean Architecture', 'Clean Architecture'],
  ])('normalizes generated title for prompt "%s"', async (prompt, generatedTitle, expectedTitle) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      title: generatedTitle,
      code: 'flowchart LR\n A --> B',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })));

    await expect(generateDiagram({
      prompt,
      signal: new AbortController().signal,
    })).resolves.toMatchObject({ title: expectedTitle });
  });

  it('shows an honest connection message instead of generating a fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(generateDiagram(request())).rejects.toThrow('Gemini API server is unavailable. Start it with npm run server');
  });

  it('explains an unconfigured endpoint response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<!doctype html>', { status: 200 })));
    await expect(generateDiagram(request())).rejects.toThrow('Gemini API server is not connected. Start it with npm run server');
  });

  it('sends conversation context and retries once with Mermaid parser feedback', async () => {
    vi.mocked(parseError).mockResolvedValueOnce('Unexpected token near line 2').mockResolvedValueOnce(null);
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 'not Mermaid syntax' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 'flowchart LR\n A --> B' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }));
    vi.stubGlobal('fetch', fetch);

    await expect(generateDiagram({
      prompt: 'Add a cache',
      context: [{ role: 'assistant', text: '', code: 'flowchart LR\n A --> B' }],
      currentCode: 'flowchart LR\n A --> B',
      currentTitle: 'RAG Pipeline',
      signal: new AbortController().signal,
    })).resolves.toEqual({ code: 'flowchart LR\n A --> B\n' });

    expect(fetch).toHaveBeenCalledTimes(2);
    const firstBody = JSON.parse(String(fetch.mock.calls[0][1].body));
    const repairBody = JSON.parse(String(fetch.mock.calls[1][1].body));
    expect(firstBody).toMatchObject({
      prompt: 'Add a cache',
      currentCode: 'flowchart LR\n A --> B',
      currentTitle: 'RAG Pipeline',
      context: [{ role: 'assistant', text: '', code: 'flowchart LR\n A --> B' }],
    });
    expect(repairBody).toMatchObject({
      currentCode: 'not Mermaid syntax\n',
      currentTitle: 'RAG Pipeline',
      repairError: 'Unexpected token near line 2',
    });
  });

  it('reports the Gemini server configuration message clearly', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      error: 'Gemini is not configured. Add GEMINI_API_KEY to the project .env file.',
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })));
    await expect(generateDiagram(request())).rejects.toThrow('Add GEMINI_API_KEY to the project .env file');
  });

  it('rejects when the user cancels the request', async () => {
    const fetch = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    const result = generateDiagram(request(controller.signal));
    controller.abort();
    await expect(result).rejects.toMatchObject({ name: 'AbortError' });
  });
});
