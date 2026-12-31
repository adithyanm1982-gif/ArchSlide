import { useEffect, useRef, useState } from 'react';
import { THEMES } from '../data/themes';
import { useDiagramRender } from '../hooks';
import type { ChatMessage } from '../utils/chats';
import Logo from './Logo';

const EXAMPLES = [
  'Draw a horizontal RAG pipeline with PDF loader, chunker, vector DB, and LLM',
  'Create a vertical microservices e-commerce architecture in soft blue',
  'Show how a browser request flows through a CDN, API, cache, and database',
  'Diagram an OAuth login sequence between a user, app, and auth server',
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
        <Logo className="welcome-logo" />
        <p className="welcome-tagline">Precision Architecture &amp; Technical Image Generation</p>
        <h2>What would you like to diagram?</h2>
        <p>Describe the idea in your own words. ArchSlide will turn it into a clear, editable diagram.</p>
        <span className="welcome-badge">
          Instant Vector Clarity <span aria-hidden="true">•</span> Built for Hackathons &amp; Professionals
        </span>
        <div className="example-prompts">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => onExample(example)}>{example}</button>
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
