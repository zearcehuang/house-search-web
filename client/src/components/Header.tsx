import { Building2, Columns3, Database, Heart, LayoutGrid, Map as MapIcon } from 'lucide-react';
import type { DataSourceMode } from '../types/housing';

interface HeaderProps {
  readonly dataSourceMode: DataSourceMode;
  readonly resolvedSource?: DataSourceMode | 'mixed';
  readonly cached?: boolean;
  readonly isScanning?: boolean;
  readonly mobileView: 'list' | 'map';
  readonly favoriteCount: number;
  readonly compareCount: number;
  readonly onChangeDataSource: (mode: DataSourceMode) => void;
  readonly onToggleMobileView: (view: 'list' | 'map') => void;
  readonly onOpenFavorites: () => void;
  readonly onOpenCompare: () => void;
}

export function Header({
  dataSourceMode,
  resolvedSource,
  cached,
  isScanning = false,
  mobileView,
  favoriteCount,
  compareCount,
  onChangeDataSource,
  onToggleMobileView,
  onOpenFavorites,
  onOpenCompare,
}: HeaderProps) {
  const sourceBadge = (() => {
    if (resolvedSource === 'mock') {
      return {
        text: '離線範例（8 站示範）',
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    }
    if (isScanning) {
      return {
        text: '即時串流掃描中…',
        cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
    }
    if (resolvedSource === 'live' || resolvedSource === 'mixed' || resolvedSource === 'auto') {
      return {
        text: cached ? '4 站即時（快取秒開）' : '4 站即時多頁',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
    return null;
  })();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3.5 py-1.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-900">築尋台灣</h1>
            <span className="hidden text-[11px] text-slate-500 xl:inline">
              跨平台即時地圖找房・免費官方圖資
            </span>
          </div>
          {sourceBadge && (
            <span
              className={`ml-1 hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium md:inline-flex ${sourceBadge.cls}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full bg-current ${isScanning ? 'animate-ping' : ''}`} />
              {sourceBadge.text}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Mobile view switch */}
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => onToggleMobileView('list')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mobileView === 'list'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              列表
            </button>
            <button
              type="button"
              onClick={() => onToggleMobileView('map')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mobileView === 'map'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              地圖
            </button>
          </div>

          {/* Data source mode selector */}
          <label className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600 sm:inline-flex">
            <Database className="h-3.5 w-3.5 text-slate-400" />
            <span className="sr-only">資料來源模式</span>
            <select
              aria-label="資料來源模式"
              value={dataSourceMode === 'live' ? 'auto' : dataSourceMode}
              onChange={(e) => onChangeDataSource(e.target.value as DataSourceMode)}
              className="bg-transparent text-xs font-medium text-slate-700 outline-none"
            >
              <option value="auto">即時掃描（591・好房・5168・住商）</option>
              <option value="mock">離線範例資料（8站示範）</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onOpenCompare}
            className="relative inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">比較</span>
            {compareCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] leading-none text-white">
                {compareCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenFavorites}
            className="relative inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-600"
          >
            <Heart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">收藏</span>
            {favoriteCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white">
                {favoriteCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
