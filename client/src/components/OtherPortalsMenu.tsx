import { ChevronDown, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PortalStatus } from '../types/portal';

interface OtherPortalsMenuProps {
  readonly portals: readonly PortalStatus[];
}

export function OtherPortalsMenu({ portals }: OtherPortalsMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (portals.length === 0) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
          open
            ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:text-indigo-700'
        }`}
      >
        <ExternalLink className="h-3 w-3" />
        <span>其他平台直連 ({portals.length})</span>
        <ChevronDown className={`h-3 w-3 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full right-0 z-50 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xl">
          <div className="mb-2 px-1">
            <p className="text-xs font-bold text-slate-800">預填目前條件直連官網</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              下列網站採瀏覽器端防護或動態載入，點擊直接帶入縣市、區域與預算前往瀏覽。
            </p>
          </div>
          <div className="space-y-1">
            {portals.map((portal) => (
              <a
                key={portal.id}
                href={portal.searchUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-2.5 py-2 text-xs transition hover:border-indigo-200 hover:bg-indigo-50/50"
              >
                <div className="min-w-0 pr-2">
                  <div className="font-bold text-slate-800">{portal.name}</div>
                  <div className="truncate text-[10px] text-slate-500">{portal.message}</div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
