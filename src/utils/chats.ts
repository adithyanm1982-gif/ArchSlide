import { THEMES, type ThemeId } from '../data/themes';

export const CHAT_STORAGE_KEY = 'archslide:chats:v2';
const STORAGE_VERSION = 2;

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  title?: string;
  code?: string;
  theme?: ThemeId;
  timestamp: number;
  attachmentName?: string;
  attachmentPreview?: string;
  replyTo?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatState {
  chats: ChatThread[];
  activeChatId: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)
    || typeof value.id !== 'string'
    || (value.role !== 'user' && value.role !== 'assistant')
    || typeof value.text !== 'string'
    || typeof value.timestamp !== 'number'
    || !Number.isFinite(value.timestamp)
    || Math.abs(value.timestamp) > 8.64e15) return null;

  const message: ChatMessage = {
    id: value.id,
    role: value.role,
    text: value.text,
    timestamp: value.timestamp,
  };
  if (typeof value.title === 'string' && value.title.length <= 120) message.title = value.title;
  if (typeof value.code === 'string') message.code = value.code;
  if (typeof value.theme === 'string' && Object.hasOwn(THEMES, value.theme)) message.theme = value.theme as ThemeId;
  if (typeof value.attachmentName === 'string') message.attachmentName = value.attachmentName;
  if (typeof value.replyTo === 'string') message.replyTo = value.replyTo;
  return message;
}

function parseChat(value: unknown): ChatThread | null {
  if (!isRecord(value)
    || typeof value.id !== 'string'
    || typeof value.title !== 'string'
    || !Array.isArray(value.messages)
    || typeof value.createdAt !== 'number'
    || !Number.isFinite(value.createdAt)
    || typeof value.updatedAt !== 'number'
    || !Number.isFinite(value.updatedAt)) return null;

  const messages: ChatMessage[] = [];
  for (const rawMessage of value.messages) {
    const message = parseMessage(rawMessage);
    if (!message) return null;
    messages.push(message);
  }
  return {
    id: value.id,
    title: value.title,
    messages,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export function loadChatState(): ChatState {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return { chats: [], activeChatId: null };
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== STORAGE_VERSION || !Array.isArray(data.chats)) {
      return { chats: [], activeChatId: null };
    }

    const chats = data.chats.map(parseChat).filter((chat): chat is ChatThread => chat !== null);
    const activeChatId = typeof data.activeChatId === 'string'
      && chats.some((chat) => chat.id === data.activeChatId)
      ? data.activeChatId
      : chats[0]?.id ?? null;
    return { chats, activeChatId };
  } catch {
    return { chats: [], activeChatId: null };
  }
}

export function saveChatState(state: ChatState): boolean {
  try {
    const chats = state.chats.map((chat) => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      messages: chat.messages.map((message) => ({
        id: message.id,
        role: message.role,
        text: message.text,
        timestamp: message.timestamp,
        ...(message.title === undefined ? {} : { title: message.title }),
        ...(message.code === undefined ? {} : { code: message.code }),
        ...(message.theme === undefined ? {} : { theme: message.theme }),
        ...(message.attachmentName === undefined ? {} : { attachmentName: message.attachmentName }),
        ...(message.replyTo === undefined ? {} : { replyTo: message.replyTo }),
      })),
    }));
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      activeChatId: state.activeChatId,
      chats,
    }));
    return true;
  } catch {
    return false;
  }
}
