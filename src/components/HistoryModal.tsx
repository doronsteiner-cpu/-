import React from 'react';
import { SpinResult } from '../types/roulette';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  results: SpinResult[];
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  results,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs select-none"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-amber-900/50 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl text-slate-100 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-serif font-black text-amber-400">
              יומן סיבובים והימורים מלא
            </span>
            <span className="text-xs text-slate-400 font-mono">
              ({results.length} סיבובים)
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto space-y-2 text-xs">
          {results.length === 0 ? (
            <div className="text-center py-10 text-slate-500 italic">
              טרם בוצעו סיבובים בסשן זה. הנח הימורים ולחץ על סובב!
            </div>
          ) : (
            results.map((res, idx) => {
              const isProfit = res.netProfit > 0;
              const isLoss = res.netProfit < 0;

              return (
                <div
                  key={`spin-res-${idx}-${res.timestamp}`}
                  className="flex items-center justify-between p-3 bg-slate-950/70 border border-slate-800 rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 font-mono text-[11px] w-8">
                      #{results.length - idx}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-mono font-black text-sm text-white shadow ${
                        res.info.color === 'red'
                          ? 'bg-red-600'
                          : res.info.color === 'black'
                          ? 'bg-zinc-800 border border-zinc-600'
                          : 'bg-emerald-600'
                      }`}
                    >
                      {res.number}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-200">
                        {res.info.color === 'red'
                          ? 'אדום'
                          : res.info.color === 'black'
                          ? 'שחור'
                          : '0 (אפס)'}{' '}
                        {res.number !== 0 && `· ${res.info.isEven ? 'זוגי' : 'אי-זוגי'}`}
                      </span>
                      <span className="text-slate-400 text-[10px]">
                        הימור: ${res.totalBet} · זכייה: ${res.totalWon}
                        {res.laPartageRefund > 0 && ` (החזר La Partage: $${res.laPartageRefund})`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <span
                      className={`font-mono font-bold text-sm ${
                        isProfit
                          ? 'text-emerald-400'
                          : isLoss
                          ? 'text-red-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {isProfit ? `+$${res.netProfit}` : isLoss ? `-$${Math.abs(res.netProfit)}` : '$0'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(res.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors"
          >
            סגור
          </button>
        </div>
      </div>
    </div>
  );
};
