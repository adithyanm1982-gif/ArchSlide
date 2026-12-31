import { parseError } from './mermaid';

export interface GenerationTurn {
  role: 'user' | 'assistant';
  text: string;
  code?: string;
}

export interface GenerateInput {
  prompt: string;
  context?: GenerationTurn[];
  currentCode?: string;
  currentTitle?: string;
  image?: File;
  signal: AbortSignal;
}

export interface GenerateResult {
  code: string;
  title?: string;
}

const ENDPOINT = import.meta.env?.VITE_API_URL || '/api/generate';
const TIMEOUT_MS = 25_000;
const STYLE_ONLY_PREFIX = /^(?:(?:please|can you|could you)\s+)?(?:i want\s+(?:it|this|the diagram)\s+(?:to be\s+)?|(?:make|keep)\s+(?:it|this|the diagram)\s+|use\s+(?:a\s+|an\s+)?|switch\s+(?:it\s+)?to\s+|apply\s+(?:a\s+)?|change\s+(?:the\s+)?(?:colors?|palette|theme|layout|direction)\s+|set\s+(?:the\s+)?(?:layout|direction)\s+|orient\s+(?:it|the diagram)\s+|add\s+(?:softer|rounded|smooth)\s+(?:edges|corners)\b)/i;
const STYLE_CUE = /\b(?:colorful|vibrant|colors?|palette|pastel|dark|blue|purple|red|green|vertical|horizontal|top[- ]to[- ]bottom|left[- ]to[- ]right|layout|softer edges|rounded corners|minimalist|modern|clean)\b/i;
const STRUCTURE_CHANGE = /\b(?:add|remove|delete|insert|include|exclude|replace|rename|connect|disconnect)\s+(?!softer\s+edges\b|rounded\s+corners\b)/i;
const TITLE_STYLE_PREFIX = /^(Colorful|Vibrant|Horizontal|Vertical|Dark|Modern|Clean|Pastel|Minimalist)\s+(.+)$/i;
const DOMAIN_TITLE = /^(?:clean architecture|dark matter|vertical farming|modern art|modern architecture)\b/i;
const EXPLICIT_TITLE_REQUEST = /\b(?:rename|retitle|change|update|set)\s+(?:the\s+)?title\b|\btitle\s+(?:to|should be)\b/i;

function isStyleOnlyFollowUp(prompt: string): boolean {
  const cleanPrompt = prompt.replace(/\s+/g, ' ').trim();
  return STYLE_ONLY_PREFIX.test(cleanPrompt)
    && STYLE_CUE.test(cleanPrompt)
    && !STRUCTURE_CHANGE.test(cleanPrompt);
}

function normalizeTitle(title: string, prompt: string, currentTitle?: string): string {
  const cleanTitle = title.trim().slice(0, 120);
  if (currentTitle && isStyleOnlyFollowUp(prompt)) return currentTitle;
  if (!cleanTitle || EXPLICIT_TITLE_REQUEST.test(prompt)) return cleanTitle;

  const stylePrefix = cleanTitle.match(TITLE_STYLE_PREFIX);
  if (!stylePrefix || DOMAIN_TITLE.test(cleanTitle)) return cleanTitle;
  const [, adjective, subject] = stylePrefix;
  const existingTitle = currentTitle?.trim();
  if (existingTitle && subject.toLowerCase() === existingTitle.toLowerCase()) return existingTitle;
  return new RegExp(`\\b${adjective}\\b`, 'i').test(prompt) ? subject.trim() : cleanTitle;
}

interface GenerateBody {
  prompt: string;
  context?: GenerationTurn[];
  currentCode?: string;
  currentTitle?: string;
  repairError?: string;
  referenceImage?: { name: string; mimeType: string; dataBase64: string };
}

async function requestDiagram(body: GenerateBody, signal: AbortSignal): Promise<GenerateResult> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const isJson = response.headers.get('content-type')?.includes('application/json') ?? false;
  if ([404, 405].includes(response.status) || (response.ok && !isJson)) {
    throw new Error('The Gemini API server is not connected. Start it with npm run server, then try again.');
  }
  if (!response.ok && !isJson) {
    throw new Error('The Gemini API server is unavailable. Start it with npm run server, then try again.');
  }
  const data: unknown = isJson ? await response.json() : null;
  if (!response.ok) {
    const message = typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string'
      ? data.error
      : `The Gemini service returned ${response.status}.`;
    throw new Error(message);
  }
  if (typeof data !== 'object' || data === null || !('code' in data)
    || typeof data.code !== 'string' || !data.code.trim()) {
    throw new Error('The Gemini service returned no diagram. Please try again.');
  }
  const title = 'title' in data && typeof data.title === 'string'
    ? data.title.trim().slice(0, 120)
    : '';
  return { code: data.code, ...(title ? { title } : {}) };
}

export async function generateDiagram({
  prompt, context, currentCode, currentTitle, image, signal,
}: GenerateInput): Promise<GenerateResult> {
  const cleanPrompt = prompt.trim();
  if (!cleanPrompt) throw new Error('Describe the diagram you want, then try again.');
  signal.throwIfAborted();

  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort);
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const body: GenerateBody = {
      prompt: cleanPrompt,
      ...(context?.length ? { context } : {}),
      ...(currentCode ? { currentCode } : {}),
      ...(currentTitle ? { currentTitle } : {}),
    };
    if (image) {
      body.referenceImage = {
        name: image.name,
        mimeType: image.type,
        dataBase64: await toBase64(image),
      };
    }

    let result = await requestDiagram(body, controller.signal);
    let code = stripFence(result.code);
    const repairError = await parseError(code);
    if (repairError) {
      const repaired = await requestDiagram({
        ...body,
        currentCode: code,
        repairError,
      }, controller.signal);
      code = stripFence(repaired.code);
      if (repaired.title) result = { ...result, title: repaired.title };
      if (await parseError(code)) {
        throw new Error('The generated Mermaid syntax could not be repaired automatically. Please try again.');
      }
    }
    const title = normalizeTitle(result.title ?? '', cleanPrompt, currentTitle);
    return { code, ...(title ? { title } : {}) };
  } catch (reason) {
    if (signal.aborted) throw reason;
    if (timedOut) throw new Error('The AI service took longer than 25 seconds. Please try again.');
    if (reason instanceof TypeError) {
      throw new Error('The Gemini API server is unavailable. Start it with npm run server, then try again.');
    }
    throw reason;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

const stripFence = (code: string) =>
  code.trim().replace(/^```(?:mermaid)?\s*/i, '').replace(/\s*```$/, '') + '\n';

const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
  reader.onerror = () => reject(new Error('The reference image could not be read.'));
  reader.readAsDataURL(file);
});
