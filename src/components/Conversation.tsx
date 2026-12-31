import { useEffect, useRef, useState } from 'react';
import { THEMES } from '../data/themes';
import { useDiagramRender } from '../hooks';
import type { ChatMessage } from '../utils/chats';
import Logo from './Logo';

const EXAMPLES = [
  {
    text: 'Draw a horizontal RAG pipeline with PDF loader, chunker, vector DB, and LLM',
    icon: <><rect x="3" y="6" width="5" height="12" rx="1.5" /><rect x="16" y="6" width="5" height="12" rx="1.5" /><path d="M8 12h8m-3-3 3 3-3 3" /></>,
  },
  {
    text: 'Create a vertical microservices e-commerce architecture in soft blue',
    icon: <><rect x="4" y="4" width="7" height="6" rx="1.5" /><rect x="13" y="4" width="7" height="6" rx="1.5" /><rect x="8.5" y="14" width="7" height="6" rx="1.5" /><path d="M7.5 10v2h9v-2m-4.5 2v2" /></>,
  },
  {
    text: 'Show how a browser request flows through a CDN, API, cache, and database',
    icon: <><circle cx="12" cy="12" r="8.5" /><path d="M3.8 9h16.4M3.8 15h16.4M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17" /><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /></>,
  },
  {
    text: 'Diagram an OAuth login sequence between a user, app, and auth server',
    icon: <><path d="M12 3.2 19 6v5.3c0 4.5-2.9 7.8-7 9.5-4.1-1.7-7-5-7-9.5V6l7-2.8Z" /><rect x="9" y="10" width="6" height="5" rx="1" /><path d="M10.5 10V8.7a1.5 1.5 0 0 1 3 0V10" /></>,
  },
];

interface Props {
  messages: ChatMessage[];
  isGenerating: boolean;
  onExample: (prompt: string) => void;
  onEditCode: (id: string, code: string) => void;
  onRenderedDiagram: (id: string, svg: string | null) => void;
  onRegenerate: (message: ChatMessage) => void;
}

function DiagramCard({
  message,
  onRenderedDiagram,
  onEditCode,
  onRegenerate,
}: {
  message: ChatMessage;
  onEditCode: (id: string, code: string) => void;
  onRenderedDiagram: (id: string, svg: string | null) => void;
  onRegenerate: (message: ChatMessage) => void;
}) {
  const code = message.code ?? '';
  const theme = THEMES[message.theme ?? 'minimal'];
  const { slide, error, isCurrent } = useDiagramRender(code, theme, message.title);
  const [draftCode, setDraftCode] = useState(code);
  const changed = draftCode !== code;

  useEffect(() => setDraftCode(code), [code]);
  useEffect(() => onRenderedDiagram(message.id, slide?.svg ?? null), [message.id, onRenderedDiagram, slide?.svg]);

  return (
    <article className="diagram-card">
      {message.text && <p className="assistant-note">{message.text}</p>}
      <div className="diagram-canvas">
        {isCurrent && slide ? (
          <div className="diagram-svg" dangerouslySetInnerHTML={{ __html: slide.svg }} />
        ) : error ? (
          <p className="diagram-error" role="status">This diagram could not be rendered. You can edit the code or regenerate it.</p>
        ) : (
          <p className="diagram-loading" role="status">Preparing your diagram…</p>
        )}
      </div>
      <div className="diagram-tools">
        {message.replyTo && (
          <button type="button" className="subtle-action" onClick={() => onRegenerate(message)}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 7V3l-2 2a6 6 0 1 0 1.8 7.8M16 3l-2.5 2.5" /></svg>
            Regenerate
          </button>
        )}
        <details className="code-disclosure">
          <summary>View / Edit Code</summary>
          <div className="code-editor">
            <textarea aria-label="Mermaid code" value={draftCode} spellCheck={false}
              onChange={(event) => setDraftCode(event.target.value)} />
            <button type="button" className="subtle-action" disabled={!changed}
              onClick={() => onEditCode(message.id, draftCode)}>
              Apply code
            </button>
          </div>
        </details>
      </div>
    </article>
  );
}

export default function Conversation({
  messages,
  isGenerating,
  onExample,
  onEditCode,
  onRenderedDiagram,
  onRegenerate,
}: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isGenerating]);

  if (messages.length === 0) {
    return (
      <section className="welcome" aria-label="Start a diagram">
        <div className="welcome-decor welcome-decor-left" aria-hidden="true">
          <svg viewBox="0 0 180 140" fill="none">
            <path d="M12 100h42l18-18h40l18-18h38M30 35h34l14 14h30" />
            <circle cx="12" cy="100" r="4" /><circle cx="54" cy="100" r="4" />
            <circle cx="112" cy="82" r="4" /><circle cx="168" cy="64" r="4" />
            <path d="m23 21 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" />
          </svg>
        </div>
        <div className="welcome-decor welcome-decor-right" aria-hidden="true">
          <svg viewBox="0 0 180 140" fill="none">
            <path d="M168 100h-42l-18-18H68L50 64H12M150 35h-34l-14 14H72" />
            <circle cx="168" cy="100" r="4" /><circle cx="126" cy="100" r="4" />
            <circle cx="68" cy="82" r="4" /><circle cx="12" cy="64" r="4" />
            <circle cx="145" cy="30" r="12" /><circle cx="145" cy="30" r="4" />
          </svg>
        </div>
        <div className="welcome-logo-shell">
          <span className="welcome-logo-halo" aria-hidden="true" />
          <Logo className="welcome-logo" />
        </div>
        <p className="welcome-tagline">Precision Architecture &amp; Technical Image Generation</p>
        <h2 className="welcome-title">What would you like to diagram?</h2>
        <p>Describe the idea in your own words. ArchSlide will turn it into a clear, editable diagram.</p>
        <span className="welcome-badge">
          Instant Vector Clarity <span aria-hidden="true">•</span> Built for Hackathons &amp; Professionals
        </span>
        <div className="welcome-capabilities" aria-label="Diagram features">
          <span><i aria-hidden="true" />ELK Auto-Layout</span>
          <span><i aria-hidden="true" />Vector Exact</span>
          <span><i aria-hidden="true" />PNG · JPEG · WebP · SVG · ZIP</span>
        </div>
        <div className="example-prompts">
          {EXAMPLES.map((example) => (
            <button key={example.text} type="button" onClick={() => onExample(example.text)}>
              <span className="prompt-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">{example.icon}</svg>
              </span>
              <span className="prompt-text">{example.text}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="conversation" aria-label="Conversation">
      {messages.map((message) => (
        <article className={`message ${message.role}`} key={message.id}>
          {message.role === 'assistant' && <span className="assistant-mark" aria-hidden="true">A</span>}
          <div className="message-content">
            {message.role === 'user' ? (
              <div className="user-bubble">
                {message.text && <p>{message.text}</p>}
                {message.attachmentPreview ? (
                  <img className="message-attachment" src={message.attachmentPreview} alt={`Attached: ${message.attachmentName ?? 'reference image'}`} />
                ) : message.attachmentName ? (
                  <span className="message-attachment-name">{message.attachmentName}</span>
                ) : null}
              </div>
            ) : message.code ? (
              <DiagramCard
                message={message}
                onEditCode={onEditCode}
                onRenderedDiagram={onRenderedDiagram}
                onRegenerate={onRegenerate}
              />
            ) : (
              <>
                <p className="assistant-note" role="status">{message.text}</p>
                {message.replyTo && (
                  <button type="button" className="subtle-action" onClick={() => onRegenerate(message)}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 7V3l-2 2a6 6 0 1 0 1.8 7.8M16 3l-2.5 2.5" /></svg>
                    Try again
                  </button>
                )}
              </>
            )}
            <time className="message-time" dateTime={new Date(message.timestamp).toISOString()}>
              {new Date(message.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </time>
          </div>
        </article>
      ))}
      {isGenerating && (
        <div className="message assistant" role="status">
          <span className="assistant-mark" aria-hidden="true">A</span>
          <div className="thinking"><span />Thinking through your diagram…</div>
        </div>
      )}
      <div ref={endRef} />
    </section>
  );
}
