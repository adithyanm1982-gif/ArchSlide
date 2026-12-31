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
  image?: File;
  signal: AbortSignal;
}

export interface GenerateResult {
  code: string;
  title?: string;
}

const ENDPOINT = import.meta.env?.VITE_API_URL || '/api/generate';
const TIMEOUT_MS = 25_000;

interface GenerateBody {
  prompt: string;
  context?: GenerationTurn[];
  currentCode?: string;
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
  prompt, context, currentCode, image, signal,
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
    return { code, ...(result.title ? { title: result.title } : {}) };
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
