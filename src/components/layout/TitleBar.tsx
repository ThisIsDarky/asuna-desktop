import { useEffect, useState } from 'react';

export function TitleBar() {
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
      aria-label="Barra de ventana Asuna Cardinal"
      className="app-drag-region z-50 flex h-[34px] w-full shrink-0 select-none items-center justify-between border-b border-[#1c2b40] bg-[#0b101b]/95 px-3 backdrop-blur-md"
    >
      {/* Identificador sutil de sistema al estilo Cardinal UI */}
      <div className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_7px_#00d8ff]" />
        <span className="font-mono text-[11px] font-medium tracking-[.16em] text-muted">
          ASUNA <span className="text-cyan">//</span> CARDINAL SYSTEM
        </span>
      </div>

      {/* Controles de ventana (no-drag) */}
      <div className="app-no-drag -mr-3 flex h-full items-stretch">
        <button
          type="button"
          onClick={handleMinimize}
          aria-label="Minimizar ventana"
          title="Minimizar"
          className="inline-flex w-11 items-center justify-center text-muted transition hover:bg-cyan/12 hover:text-cyan focus-visible:outline-none"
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
          >
            <path d="M2 6h8" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => void handleMaximize()}
          aria-label={isMaximized ? 'Restaurar ventana' : 'Maximizar ventana'}
          title={isMaximized ? 'Restaurar' : 'Maximizar'}
          className="inline-flex w-11 items-center justify-center text-muted transition hover:bg-cyan/12 hover:text-cyan focus-visible:outline-none"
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
            >
              <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar a segundo plano"
          title="Cerrar (Minimizar a bandeja)"
          className="inline-flex w-11 items-center justify-center text-muted transition hover:bg-[#e11d48]/80 hover:text-white focus-visible:outline-none"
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
          >
            <path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
