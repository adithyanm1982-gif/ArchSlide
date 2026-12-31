// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { CHAT_STORAGE_KEY, loadChatState, saveChatState, type ChatThread } from '../utils/chats';

const thread: ChatThread = {
  id: 'chat-1',
  title: 'RAG diagram',
  createdAt: 100,
  updatedAt: 200,
  messages: [
    { id: 'user-1', role: 'user', text: 'Draw a RAG pipeline', timestamp: 110, attachmentName: 'ref.png' },
    { id: 'assistant-1', role: 'assistant', text: '', title: 'RAG pipeline', code: 'flowchart LR\n A --> B', theme: 'slate', timestamp: 120, replyTo: 'user-1' },
  ],
};

const put = (value: unknown) => localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(value));

describe('chat history storage', () => {
  beforeEach(() => localStorage.clear());

  it('starts with an empty chat list', () => {
    expect(loadChatState()).toEqual({ chats: [], activeChatId: null });
  });

  it('falls back safely from corrupted JSON or an unsupported version', () => {
    localStorage.setItem(CHAT_STORAGE_KEY, '{broken');
    expect(loadChatState()).toEqual({ chats: [], activeChatId: null });
    put({ version: 1, chats: [thread] });
    expect(loadChatState()).toEqual({ chats: [], activeChatId: null });
  });

  it('round-trips threads and active conversation without persisting image previews', () => {
    const preview = { ...thread, messages: [{ ...thread.messages[0]!, attachmentPreview: 'blob:private-preview' }, thread.messages[1]!] };
    expect(saveChatState({ chats: [preview], activeChatId: thread.id })).toBe(true);
    const saved = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY)!);
    expect(saved.chats[0].messages[0].attachmentName).toBe('ref.png');
    expect(saved.chats[0].messages[0]).not.toHaveProperty('attachmentPreview');
    expect(loadChatState()).toEqual({ chats: [thread], activeChatId: thread.id });
  });

  it('rejects malformed chats and safely chooses a valid active chat', () => {
    put({
      version: 2,
      activeChatId: 'missing',
      chats: [
        { ...thread, messages: [{ id: 'bad', role: 'user', text: 'x', timestamp: 1e100 }] },
        thread,
      ],
    });
    expect(loadChatState()).toEqual({ chats: [thread], activeChatId: thread.id });
  });

  it('does not copy prototype properties from stored objects', () => {
    put({
      version: 2,
      chats: [{ ...thread, polluted: true, messages: [{ ...thread.messages[0], __proto__: { polluted: true } }] }],
    });
    expect(loadChatState().chats[0]).not.toHaveProperty('polluted');
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});
