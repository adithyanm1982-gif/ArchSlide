import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import ReferenceUpload, { type ReferenceImage } from './ReferenceUpload';

interface Props {
  image: ReferenceImage | null;
  isGenerating: boolean;
  onImageChange: (image: ReferenceImage | null) => void;
  onSend: (text: string) => void;
  onCancel: () => void;
}

export default function Composer({ image, isGenerating, onImageChange, onSend, onCancel }: Props) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [text]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (isGenerating) return;
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form className="composer-wrap" onSubmit={submit}>
      <div className="composer">
        <ReferenceUpload image={image} onChange={onImageChange} />
        <textarea
          ref={textareaRef}
          aria-label="Describe a diagram"
          placeholder="Describe a diagram or ask to edit the image..."
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type={isGenerating ? 'button' : 'submit'}
          className={`send-button${isGenerating ? ' stop' : ''}`}
          aria-label={isGenerating ? 'Stop generating' : 'Send prompt'}
          disabled={!isGenerating && !text.trim()}
          onClick={isGenerating ? onCancel : undefined}
        >
          {isGenerating ? (
            <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="5" width="10" height="10" rx="2" /></svg>
          ) : (
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 9.5 17 3l-4.5 14-2.2-5.3L3 9.5Zm7.3 2.2L17 3" /></svg>
          )}
        </button>
      </div>
      {image && <p className="composer-hint">Reference image will be sent with your prompt.</p>}
      <p className="composer-hint">Enter to send · Shift+Enter for a new line</p>
    </form>
  );
}
