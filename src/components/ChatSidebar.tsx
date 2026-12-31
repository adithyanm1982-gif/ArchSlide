import { useState, type FormEvent } from 'react';
import type { ChatThread } from '../utils/chats';
import Logo from './Logo';

interface Props {
  open: boolean;
  chats: ChatThread[];
  activeChatId: string | null;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export default function ChatSidebar({
  open, chats, activeChatId, onNew, onSelect, onRename, onDelete, onClose,
}: Props) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const orderedChats = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  const submitRename = (event: FormEvent, id: string) => {
    event.preventDefault();
    const title = renameValue.trim();
    if (title) onRename(id, title);
    setRenaming(null);
  };

  return (
    <>
      <button
        type="button"
        className={`sidebar-backdrop${open ? ' visible' : ''}`}
        aria-label="Close sidebar"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside className={`sidebar${open ? ' open' : ''}`} aria-label="Chat history" aria-hidden={!open}>
        <div className="sidebar-brand">
          <Logo className="brand-logo" />
          <span>ArchSlide</span>
        </div>
        <button type="button" className="new-chat" onClick={onNew}>
          <span aria-hidden="true">＋</span> New Diagram
          <svg className="new-chat-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 6 6-6 6" /></svg>
        </button>
        <div className="history-heading">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 5.5h12v9H9l-3.5 2v-2H4z" /><path d="M7 8.5h6M7 11h4" /></svg>
          Recent
        </div>
        <nav className="history-list" aria-label="Conversations">
          {orderedChats.map((chat) => (
            <div className={`history-item${chat.id === activeChatId ? ' active' : ''}`} key={chat.id}>
              {renaming === chat.id ? (
                <form onSubmit={(event) => submitRename(event, chat.id)}>
                  <input
                    autoFocus
                    aria-label="Rename conversation"
                    value={renameValue}
                    maxLength={80}
                    onChange={(event) => setRenameValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setRenaming(null);
                    }}
                    onBlur={() => setRenaming(null)}
                  />
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className="history-title"
                    aria-current={chat.id === activeChatId ? 'page' : undefined}
                    onClick={() => { onSelect(chat.id); onClose(); }}
                  >
                    {chat.title || 'New Diagram'}
                  </button>
                  <div className="history-actions">
                    <button
                      type="button"
                      aria-label={`Rename ${chat.title || 'New Diagram'}`}
                      title="Rename"
                      onClick={() => { setRenameValue(chat.title); setRenaming(chat.id); }}
                    >
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m13.8 3.2 3 3-9.7 9.7-4 .9.9-4zM12.4 4.6l3 3" /></svg>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${chat.title || 'New Diagram'}`}
                      title="Delete"
                      onClick={() => onDelete(chat.id)}
                    >
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2m-6 0 1 10h6l1-10M8 9v4m4-4v4" /></svg>
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {orderedChats.length === 0 && <p className="history-empty">Your diagrams will appear here.</p>}
        </nav>
        <div className="sidebar-architecture" aria-hidden="true">
          <svg viewBox="0 0 220 190" fill="none">
            <path className="architecture-plane" d="m110 20 86 48-86 49-86-49 86-49Z" />
            <path className="architecture-face" d="m24 68 86 49v37L24 105V68Zm172 0-86 49v37l86-49V68Z" />
            <path className="architecture-edge" d="m110 20 86 48v37l-86 49-86-49V68l86-48Z" />
            <path className="architecture-layer" d="m46 112 64 37 64-37M60 130l50 29 50-29" />
            <path className="architecture-core" d="m110 53 34 19-34 20-34-20 34-19Zm-34 19v27l34 19V92m34-20v27l-34 19" />
            <circle cx="110" cy="72" r="5" />
          </svg>
        </div>
        <div className="sidebar-foot">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 16 5v4.6c0 3.8-2.5 6.5-6 7.9-3.5-1.4-6-4.1-6-7.9V5l6-2.5Z" /><path d="m7.5 10 1.7 1.7 3.5-3.5" /></svg>
          Private to this browser
        </div>
      </aside>
    </>
  );
}
