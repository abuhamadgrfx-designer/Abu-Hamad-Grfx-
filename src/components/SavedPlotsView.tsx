import React from 'react';
import { Trash2, FolderOpen } from 'lucide-react';
import type { TranslationStrings } from '../lib/i18n';
import type { SavedPlot } from '../lib/units';

interface SavedPlotsViewProps {
  plots: SavedPlot[];
  t: TranslationStrings;
  onLoadPlot: (plot: SavedPlot) => void;
  onDeletePlot: (id: string) => void;
}

export const SavedPlotsView: React.FC<SavedPlotsViewProps> = ({
  plots,
  t,
  onLoadPlot,
  onDeletePlot,
}) => {
  if (plots.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
        <h2 className="text-lg font-bold text-slate-900">{t.savedEmptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          {t.savedEmptyBody}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      {plots.map((plot) => {
        const dateLabel = new Date(plot.createdAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });

        return (
          <div
            key={plot.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900">{plot.title}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{dateLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{t.unitNames[plot.unit]}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {plot.triangles.length} {t.trianglesCount}
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-mono-tabular text-lg font-bold text-emerald-800">
                  {plot.kanalPart} {t.kanalUnit} · {plot.marlaPart} {t.marlaUnit} ·{' '}
                  {plot.sarsaiPart.toFixed(1)} {t.sarsaiUnit}
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-slate-700">
                  {plot.totalSqFt.toLocaleString(undefined, { maximumFractionDigits: 2 })} {t.sqftUnit}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onLoadPlot(plot)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap cursor-pointer"
              >
                <FolderOpen className="h-4 w-4 shrink-0" />
                <span>{t.loadIntoCalc}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePlot(plot.id)}
                aria-label={t.deletePlot}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
