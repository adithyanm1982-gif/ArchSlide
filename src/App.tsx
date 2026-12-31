import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ChatSidebar from './components/ChatSidebar';
import Composer from './components/Composer';
import Conversation from './components/Conversation';
import Header, { type DownloadFormat } from './components/Header';
import type { ReferenceImage } from './components/ReferenceUpload';
import { THEMES } from './data/themes';
import { generateDiagram, type GenerationTurn } from './utils/ai';
import {
  loadChatState,
  saveChatState,
  type ChatMessage,
  type ChatThread,
} from './utils/chats';
import { exportJpeg, exportPng, exportSvg, exportWebp, exportZip } from './utils/export';
import { parseError } from './utils/mermaid';
import { loadUiTheme, saveUiTheme } from './utils/uiTheme';
import type { UiThemeId } from './data/uiThemes';

const makeId = () => crypto.randomUUID();
const DOWNLOAD_LABELS: Record<DownloadFormat, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WebP',
  svg: 'SVG',
  zip: 'ZIP bundle',
};

const toGenerationContext = (messages: ChatMessage[]): GenerationTurn[] =>
  messages.map(({ role, text, code }) => ({
    role,
    text,
    ...(code === undefined ? {} : { code }),
  }));

function titleFromPrompt(prompt: string): string {
  const clean = prompt.replace(/\s+/g, ' ').trim();
  return clean.length > 42 ? `${clean.slice(0, 42).trimEnd()}…` : clean || 'New Diagram';
}

export default function App() {
  const [chatState, setChatState] = useState(loadChatState);
  const [uiTheme, setUiTheme] = useState<UiThemeId>(loadUiTheme);
  const [uiThemeStorageError, setUiThemeStorageError] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    !window.matchMedia('(max-width: 700px)').matches);
  const [image, setImage] = useState<ReferenceImage | null>(null);
  const [pendingChats, setPendingChats] = useState<Set<string>>(() => new Set());
  const [storageError, setStorageError] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [renderedDiagram, setRenderedDiagram] = useState<{ messageId: string; svg: string } | null>(null);
  const controllers = useRef(new Map<string, AbortController>());
  const filesByMessage = useRef(new Map<string, File>());
  const previewUrls = useRef(new Set<string>());

  const activeChat = chatState.chats.find((chat) => chat.id === chatState.activeChatId) ?? null;
  const activeBusy = activeChat ? pendingChats.has(activeChat.id) : false;
  const latestDiagram = activeChat?.messages.slice().reverse()
    .find((message) => message.role === 'assistant' && message.code) ?? null;

  const onRenderedDiagram = useCallback((messageId: string, svg: string | null) => {
    if (messageId !== latestDiagram?.id) return;
    setRenderedDiagram((current) => {
      if (!svg) return current?.messageId === messageId ? null : current;
      if (current?.messageId === messageId && current.svg === svg) return current;
      return { messageId, svg };
    });
  }, [latestDiagram?.id]);

  useEffect(() => {
    setStorageError(!saveChatState(chatState));
  }, [chatState]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = uiTheme;
  }, [uiTheme]);

  useEffect(() => {
    setUiThemeStorageError(!saveUiTheme(uiTheme));
  }, [uiTheme]);

  useEffect(() => {
    if (!image) return;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  useEffect(() => () => {
    controllers.current.forEach((controller) => controller.abort());
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const updateChat = (id: string, update: (chat: ChatThread) => ChatThread) => {
    setChatState((previous) => ({
      ...previous,
      chats: previous.chats.map((chat) => chat.id === id ? update(chat) : chat),
    }));
  };

  const setPending = (id: string, pending: boolean) => {
    setPendingChats((previous) => {
      const next = new Set(previous);
      if (pending) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const closeSidebarOnMobile = () => {
    if (window.matchMedia('(max-width: 700px)').matches) setSidebarOpen(false);
  };

  const revokePreviews = (chat: ChatThread) => {
    for (const message of chat.messages) {
      if (message.attachmentPreview) {
        URL.revokeObjectURL(message.attachmentPreview);
        previewUrls.current.delete(message.attachmentPreview);
      }
      filesByMessage.current.delete(message.id);
    }
  };

  const createChat = () => {
    const now = Date.now();
    const chat: ChatThread = {
      id: makeId(),
      title: 'New Diagram',
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    setChatState((previous) => ({
      chats: [chat, ...previous.chats],
      activeChatId: chat.id,
    }));
    setImage(null);
    setDownloadError(null);
    setDownloadStatus(null);
    closeSidebarOnMobile();
  };

  const selectChat = (id: string) => {
    setChatState((previous) => ({ ...previous, activeChatId: id }));
    setImage(null);
    setDownloadError(null);
    setDownloadStatus(null);
  };

  const renameChat = (id: string, title: string) => {
    updateChat(id, (chat) => ({ ...chat, title, updatedAt: Date.now() }));
  };

  const deleteChat = (id: string) => {
    const deleted = chatState.chats.find((chat) => chat.id === id);
    if (deleted) revokePreviews(deleted);
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    setPending(id, false);
    setChatState((previous) => {
      const chats = previous.chats.filter((chat) => chat.id !== id);
      return {
        chats,
        activeChatId: previous.activeChatId === id ? chats[0]?.id ?? null : previous.activeChatId,
      };
    });
    setImage(null);
  };

  const addUserMessage = (prompt: string, attached: ReferenceImage | null) => {
    const now = Date.now();
    const existing = activeChat;
    const chatId = existing?.id ?? makeId();
    const userMessage: ChatMessage = {
      id: makeId(),
      role: 'user',
      text: prompt,
      timestamp: now,
    };
    if (attached) {
      userMessage.attachmentName = attached.name;
      userMessage.attachmentPreview = URL.createObjectURL(attached.file);
      previewUrls.current.add(userMessage.attachmentPreview);
      filesByMessage.current.set(userMessage.id, attached.file);
    }

    setChatState((previous) => {
      const current = previous.chats.find((chat) => chat.id === chatId);
      if (current) {
        const messages = [...current.messages, userMessage];
        return {
          ...previous,
          activeChatId: chatId,
          chats: previous.chats.map((chat) => chat.id === chatId ? {
            ...chat,
            title: chat.messages.length === 0 ? titleFromPrompt(prompt) : chat.title,
            messages,
            updatedAt: now,
          } : chat),
        };
      }
      const chat: ChatThread = {
        id: chatId,
        title: titleFromPrompt(prompt),
        messages: [userMessage],
        createdAt: now,
        updatedAt: now,
      };
      return { chats: [chat, ...previous.chats], activeChatId: chatId };
    });
    return { chatId, userMessage };
  };

  const generateReply = async (
    chatId: string,
    userMessage: ChatMessage,
    imageFile?: File,
    replaceMessageId?: string,
    context: GenerationTurn[] = [],
    currentCode?: string,
    currentTitle?: string,
  ) => {
    controllers.current.get(chatId)?.abort();
    const controller = new AbortController();
    controllers.current.set(chatId, controller);
    setPending(chatId, true);
    const assistantId = replaceMessageId ?? makeId();
    try {
      const result = await generateDiagram({
        prompt: userMessage.text,
        context,
        currentCode,
        currentTitle,
        image: imageFile,
        signal: controller.signal,
      });
      const problem = await parseError(result.code);
      const assistant: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        text: problem ? 'I couldn’t render that response. Try regenerating or edit the code below.' : '',
        ...(result.title ? { title: result.title } : {}),
        code: result.code,
        theme: 'minimal',
        timestamp: Date.now(),
        replyTo: userMessage.id,
      };
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: replaceMessageId
          ? chat.messages.map((message) => message.id === assistantId ? assistant : message)
          : [...chat.messages, assistant],
        updatedAt: Date.now(),
      }));
    } catch (reason) {
      const text = controller.signal.aborted
        ? 'Generation stopped. Send the prompt again whenever you’re ready.'
        : reason instanceof Error ? reason.message : 'Something went wrong while generating the diagram.';
      const assistant: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        text,
        timestamp: Date.now(),
        replyTo: userMessage.id,
      };
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: replaceMessageId
          ? chat.messages.map((message) => message.id === assistantId ? assistant : message)
          : [...chat.messages, assistant],
        updatedAt: Date.now(),
      }));
    } finally {
      if (controllers.current.get(chatId) === controller) {
        controllers.current.delete(chatId);
        setPending(chatId, false);
      }
    }
  };

  const sendPrompt = (prompt: string) => {
    const context = toGenerationContext(activeChat?.messages ?? []);
    const currentCode = latestDiagram?.code;
    const currentTitle = latestDiagram?.title;
    const { chatId, userMessage } = addUserMessage(prompt, image);
    const file = image?.file;
    setImage(null);
    setDownloadError(null);
    setDownloadStatus(null);
    void generateReply(chatId, userMessage, file, undefined, context, currentCode, currentTitle);
  };

  const regenerate = (assistant: ChatMessage) => {
    if (!activeChat || !assistant.replyTo || pendingChats.has(activeChat.id)) return;
    const userMessage = activeChat.messages.find((message) => message.id === assistant.replyTo);
    if (userMessage) {
      const userIndex = activeChat.messages.findIndex((message) => message.id === userMessage.id);
      const contextMessages = activeChat.messages.slice(0, userIndex);
      const context = toGenerationContext(contextMessages);
      const previousDiagram = contextMessages.slice().reverse()
        .find((message) => message.role === 'assistant' && message.code);
      const currentCode = previousDiagram?.code;
      const currentTitle = assistant.title ?? previousDiagram?.title;
      void generateReply(
        activeChat.id,
        userMessage,
        filesByMessage.current.get(userMessage.id),
        assistant.id,
        context,
        currentCode,
        currentTitle,
      );
    }
  };

  const editCode = (messageId: string, code: string) => {
    if (!activeChat) return;
    updateChat(activeChat.id, (chat) => ({
      ...chat,
      updatedAt: Date.now(),
      messages: chat.messages.map((message) => message.id === messageId
        ? { ...message, code, timestamp: Date.now() }
        : message),
    }));
  };

  const cancelGeneration = () => {
    if (activeChat) controllers.current.get(activeChat.id)?.abort();
  };

  const download = async (format: DownloadFormat) => {
    if (!latestDiagram?.code) return;
    setDownloadError(null);
    setDownloadStatus(null);
    const slideSvg = renderedDiagram?.messageId === latestDiagram.id ? renderedDiagram.svg : null;
    if (!slideSvg) {
      setDownloadError('The diagram is still rendering. Try downloading again in a moment.');
      return;
    }
    setDownloadStatus(`Preparing ${DOWNLOAD_LABELS[format]}…`);
    try {
      const theme = THEMES[latestDiagram.theme ?? 'minimal'];
      if (format === 'svg') exportSvg(slideSvg);
      else if (format === 'png') await exportPng(slideSvg, theme.background);
      else if (format === 'jpeg') await exportJpeg(slideSvg, theme.background);
      else if (format === 'webp') await exportWebp(slideSvg, theme.background);
      else await exportZip(slideSvg, latestDiagram.code, theme.background);
      setDownloadStatus(`${DOWNLOAD_LABELS[format]} downloaded.`);
    } catch (reason) {
      setDownloadStatus(null);
      setDownloadError(reason instanceof Error ? reason.message : 'The diagram could not be downloaded.');
    }
  };

  const title = activeChat?.title ?? 'New Diagram';
  const messages = useMemo(() => activeChat?.messages ?? [], [activeChat]);

  return (
    <div className={`app-shell${sidebarOpen ? ' sidebar-open' : ''}`}>
      <ChatSidebar
        open={sidebarOpen}
        chats={chatState.chats}
        activeChatId={chatState.activeChatId}
        onNew={createChat}
        onSelect={selectChat}
        onRename={renameChat}
        onDelete={deleteChat}
        onClose={closeSidebarOnMobile}
      />
      <main className="main-area">
        <Header
          title={title}
          uiTheme={uiTheme}
          themeStorageError={uiThemeStorageError}
          canDownload={Boolean(latestDiagram && renderedDiagram?.messageId === latestDiagram.id)}
          downloadError={downloadError}
          downloadStatus={downloadStatus}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onUiThemeChange={setUiTheme}
          onDownload={(format) => { void download(format); }}
        />
        {storageError && (
          <div className="storage-warning" role="alert">
            Chat history could not be saved in this browser. Your current conversation is still available.
          </div>
        )}
        <div className="conversation-scroll">
          <Conversation
            messages={messages}
            isGenerating={activeBusy}
            onExample={sendPrompt}
            onEditCode={editCode}
            onRenderedDiagram={onRenderedDiagram}
            onRegenerate={regenerate}
          />
        </div>
        <Composer
          image={image}
          isGenerating={activeBusy}
          onImageChange={setImage}
          onSend={sendPrompt}
          onCancel={cancelGeneration}
        />
      </main>
    </div>
  );
}
