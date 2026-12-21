import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

const dragStyle = { WebkitAppRegion: 'drag' } as CSSProperties;
const noDragStyle = { WebkitAppRegion: 'no-drag' } as CSSProperties;

export function TitleBar({ activeView }: { activeView?: string }) {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (!window.asunaAPI?.onMaximizeChange) return;
    const unsubscribe = window.asunaAPI.onMaximizeChange(({ isMaximized: max }) => {
      setIsMaximized(max);
    });
    return unsubscribe;
  }, []);

  const handleMinimize = () => {
    void window.asunaAPI?.minimizeWindow();
  };

  const handleMaximize = async () => {
    const res = await window.asunaAPI?.maximizeWindow();
    if (res && typeof res.isMaximized === 'boolean') {
      setIsMaximized(res.isMaximized);
    } else {
      setIsMaximized((prev) => !prev);
    }
  };

  const handleClose = () => {
    void window.asunaAPI?.closeWindow();
  };

  return (
    <div
      role="banner"
      aria-label="Barra de ventana Asuna"
      style={dragStyle}
      className="app-drag-region z-50 flex h-[34px] w-full shrink-0 select-none items-center justify-between border-b border-white/7 bg-[#0b101b]/95 pl-3.5 backdrop-blur-md"
    >
      {/* Identidad limpia: punto de estado + Asuna semibold + insignia y vista */}
      <div className="pointer-events-none flex items-center gap-2.5">
        <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_7px_#00d8ff]" />
        <span className="text-xs font-semibold tracking-wide text-ink">
          Asuna
        </span>
        <span className="rounded border border-cyan/25 bg-cyan/10 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-cyan">
          Command Deck
        </span>
        {activeView && (
          <>
            <span className="h-3 w-px bg-white/10" />
            <span className="text-[11px] text-muted">{activeView}</span>
          </>
        )}
      </div>

      {/* Controles de ventana (no-drag explícito en contenedor y botones) */}
      <div
        style={noDragStyle}
        className="app-no-drag flex h-full items-stretch"
      >
        <button
          type="button"
          style={noDragStyle}
          onClick={handleMinimize}
          aria-label="Minimizar ventana"
          title="Minimizar"
          className="app-no-drag inline-flex w-11 cursor-pointer items-center justify-center text-muted transition hover:bg-cyan/15 hover:text-cyan focus-visible:outline-none"
        >
          <svg
            aria-hidden="true"
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="pointer-events-none"
          >
            <path d="M2 6h8" />
          </svg>
        </button>

        <button
          type="button"
          style={noDragStyle}
          onClick={() => void handleMaximize()}
          aria-label={isMaximized ? 'Restaurar ventana' : 'Maximizar ventana'}
          title={isMaximized ? 'Restaurar' : 'Maximizar'}
          className="app-no-drag inline-flex w-11 cursor-pointer items-center justify-center text-muted transition hover:bg-cyan/15 hover:text-cyan focus-visible:outline-none"
        >
          {isMaximized ? (
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
              className="pointer-events-none"
            >
              <rect x="2" y="4" width="6" height="6" rx="0.8" />
              <path d="M4 4V2.8A.8.8 0 0 1 4.8 2h4.4a.8.8 0 0 1 .8.8v4.4a.8.8 0 0 1-.8.8H8" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              className="pointer-events-none"
            >
              <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" />
            </svg>
          )}
        </button>

        <button
          type="button"
          style={noDragStyle}
          onClick={handleClose}
          aria-label="Cerrar ventana"
          title="Cerrar"
          className="app-no-drag inline-flex w-11 cursor-pointer items-center justify-center text-muted transition hover:bg-[#e11d48]/85 hover:text-white focus-visible:outline-none"
        >
          <svg
            aria-hidden="true"
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="pointer-events-none"
          >
            <path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
