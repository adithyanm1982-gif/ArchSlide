import { useRef, useState } from 'react';

export interface ReferenceImage {
  file: File;
  name: string;
  size: number;
  width: number;
  height: number;
  url: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];

interface Props {
  image: ReferenceImage | null;
  onChange: (image: ReferenceImage | null) => void;
}

export default function ReferenceUpload({ image, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const latest = useRef(0);
  const [error, setError] = useState<string | null>(null);

  const accept = (file: File | undefined) => {
    if (!file) return;
    const problem = !ACCEPTED.includes(file.type) ? 'Choose a PNG, JPG or WebP image.'
      : file.size > MAX_BYTES ? 'Images must be 5 MB or smaller.'
      : null;
    setError(problem);
    if (problem) return;

    const request = ++latest.current;
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (request !== latest.current) {
        URL.revokeObjectURL(url);
        return;
      }
      onChange({ file, name: file.name, size: file.size, width: probe.naturalWidth, height: probe.naturalHeight, url });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      if (request === latest.current) setError('That file could not be read as an image.');
    };
    probe.src = url;
  };

  return (
    <div className="attachment-picker">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(',')}
        hidden
        onChange={(event) => {
          accept(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {image ? (
        <div className="attachment-preview">
          <img src={image.url} alt="Attached reference" />
          <span title={image.name}>{image.name}</span>
          <button type="button" className="icon-button remove-attachment" aria-label="Remove attached image"
            onClick={() => { latest.current++; setError(null); onChange(null); }}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
          </button>
        </div>
      ) : (
        <button type="button" className="icon-button attach-button" aria-label="Attach reference image"
          title="Attach image (PNG, JPG, WebP; up to 5 MB)" onClick={() => inputRef.current?.click()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 12.5 6.7-6.7a3 3 0 0 1 4.2 4.2l-8.5 8.5a5 5 0 0 1-7.1-7.1l8.1-8.1" /></svg>
        </button>
      )}
      {error && <span className="attachment-error" role="alert">{error}</span>}
    </div>
  );
}
