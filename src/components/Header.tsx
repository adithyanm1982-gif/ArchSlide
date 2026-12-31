import { useEffect, useRef, useState } from 'react';
import { UI_THEME_OPTIONS, type UiThemeId } from '../data/uiThemes';

export type DownloadFormat = 'png' | 'jpeg' | 'webp' | 'svg' | 'zip';

interface Props {
  title: string;
  uiTheme: UiThemeId;
  themeStorageError: boolean;
  canDownload: boolean;
  downloadError: string | null;
  downloadStatus: string | null;
  onToggleSidebar: () => void;
  onUiThemeChange: (theme: UiThemeId) => void;
  onDownload: (format: DownloadFormat) => void;
}

export default function Header({
  title, uiTheme, themeStorageError, canDownload, downloadError, downloadStatus,
  onToggleSidebar, onUiThemeChange, onDownload,
}: Props) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);

  useEffect(() => () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
  }, []);

  const closeMenu = () => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setMenuClosing(true);
    closeTimer.current = window.setTimeout(() => {
      setMenuOpen(false);
      setMenuClosing(false);
      closeTimer.current = null;
    }, 190);
  };

  const download = (format: DownloadFormat) => {
    closeMenu();
    onDownload(format);
  };

  return (
    <header className="topbar">
      <button type="button" className="icon-button sidebar-toggle" aria-label="Toggle sidebar" onClick={onToggleSidebar}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2" /><path d="M9 4v16" /></svg>
      </button>
      <h1 className="chat-title" title={title}>
        <span className="live-dot" aria-hidden="true" />
        <span className="chat-title-text">{title}</span>
      </h1>
      <div className="ui-theme-switcher" role="group" aria-label="Workspace color theme">
        {UI_THEME_OPTIONS.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className={`theme-choice${uiTheme === theme.id ? ' active' : ''}`}
            aria-label={`${theme.label} theme`}
            aria-pressed={uiTheme === theme.id}
            title={theme.label}
            onClick={() => onUiThemeChange(theme.id)}
          >
            <span className={`theme-swatch swatch-${theme.id}`} aria-hidden="true" />
          </button>
        ))}
        {themeStorageError && <span className="theme-save-error" role="status">Not saved</span>}
      </div>
      <details
        className={`download-menu${menuClosing ? ' is-closing' : ''}`}
        open={menuOpen}
        ref={menuRef}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            event.preventDefault();
            closeMenu();
            menuRef.current?.querySelector('summary')?.focus();
          }
        }}
      >
        <summary
          className="download-button"
          aria-label="Download diagram"
          aria-expanded={menuOpen && !menuClosing}
          aria-disabled={!canDownload}
          onClick={(event) => {
            event.preventDefault();
            if (!canDownload) return;
            if (menuClosing) {
              if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
              closeTimer.current = null;
              setMenuClosing(false);
              setMenuOpen(true);
            } else if (menuOpen) {
              closeMenu();
            } else {
              setMenuOpen(true);
            }
          }}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5v9m0 0 3.5-3.5M10 11.5 6.5 8M3.5 13v3.5h13V13" /></svg>
          <span>Download</span>
          <svg className="chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
        </summary>
        {canDownload && (
          <div className="download-popover" role="menu" aria-label="Download format">
            <button type="button" role="menuitem" onClick={() => download('png')}>PNG · 2× crisp</button>
            <button type="button" role="menuitem" onClick={() => download('jpeg')}>JPEG · high quality</button>
            <button type="button" role="menuitem" onClick={() => download('webp')}>WebP · 2× crisp</button>
            <button type="button" role="menuitem" onClick={() => download('svg')}>SVG · vector</button>
            <button type="button" role="menuitem" onClick={() => download('zip')}>ZIP · all formats + code</button>
          </div>
        )}
      </details>
      {downloadError && <p className="topbar-error" role="alert">{downloadError}</p>}
      {downloadStatus && !menuOpen && <p className="topbar-success" role="status">{downloadStatus}</p>}
    </header>
  );
}
