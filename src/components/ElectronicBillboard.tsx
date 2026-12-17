import React from 'react';
import { NUMBERS_INFO, RED_NUMBERS } from '../game/rouletteRules';
import { TableStatistics } from '../types/roulette';

interface ElectronicBillboardProps {
  history: number[];
  statistics: TableStatistics;
  winningNumber: number | null;
  laPartage: boolean;
  onToggleLaPartage: () => void;
  onOpenRules: () => void;
  onOpenHistoryModal: () => void;
}

export const ElectronicBillboard: React.FC<ElectronicBillboardProps> = ({
  history,
  statistics,
  winningNumber,
  laPartage,
  onToggleLaPartage,
  onOpenRules,
  onOpenHistoryModal,
}) => {
  const latestNum = winningNumber ?? (history.length > 0 ? history[0] : null);
  const latestInfo = latestNum !== null ? NUMBERS_INFO[latestNum] : null;

  // Percentages computation
  const total = statistics.totalSpins || 1;
  const redPct = Math.round((statistics.redCount / total) * 100);
  const blackPct = Math.round((statistics.blackCount / total) * 100);
  const greenPct = Math.max(0, 100 - redPct - blackPct);

  const evenOddTotal = (statistics.evenCount + statistics.oddCount) || 1;
  const evenPct = Math.round((statistics.evenCount / evenOddTotal) * 100);
  const oddPct = 100 - evenPct;

  const lowHighTotal = (statistics.lowCount + statistics.highCount) || 1;
  const lowPct = Math.round((statistics.lowCount / lowHighTotal) * 100);
  const highPct = 100 - lowPct;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-2.5 py-1.5 shadow-md select-none flex flex-col gap-1.5">
      {/* Upper compact row: Latest win pill + History badges + Quick actions */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        {/* Latest Winning Hero Pill */}
        <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-800 rounded-lg px-2 py-0.5 shrink-0">
          {latestInfo ? (
            <>
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center font-mono font-black text-xs text-white shadow border ${
                  latestInfo.color === 'red'
                    ? 'bg-red-600 border-red-400'
                    : latestInfo.color === 'black'
                    ? 'bg-zinc-900 border-zinc-600'
                    : 'bg-emerald-600 border-emerald-400'
                }`}
              >
                {latestInfo.number}
              </div>
              <div className="flex flex-col text-[10px] leading-tight">
                <span className="font-bold text-white">
                  {latestInfo.color === 'red' ? 'אדום' : latestInfo.color === 'black' ? 'שחור' : 'אפס'}
                </span>
                {latestInfo.number !== 0 && (
                  <span className="text-slate-400 text-[9px]">
                    {latestInfo.isEven ? 'זוגי' : 'אי-זוגי'} · {latestInfo.isLow ? '1-18' : '19-36'}
                  </span>
                )}
              </div>
            </>
          ) : (
            <span className="text-[10px] text-slate-500 italic">ממתין...</span>
          )}
        </div>

        {/* History mini pills (Last 12) */}
        <div className="flex items-center gap-1 overflow-x-auto py-0.5">
          <span className="text-[10px] text-slate-400 font-semibold shrink-0 ml-1">תוצאות:</span>
          {history.slice(0, 12).map((num, idx) => {
            const isRed = RED_NUMBERS.has(num);
            const isZero = num === 0;
            return (
              <div
                key={`hist-${idx}-${num}`}
                className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[10px] font-mono font-bold text-white shadow-sm ${
                  idx === 0 ? 'ring-1.5 ring-yellow-400 scale-110' : 'opacity-80'
                } ${
                  isZero
                    ? 'bg-emerald-600'
                    : isRed
                    ? 'bg-red-600'
                    : 'bg-zinc-800 border border-zinc-700'
                }`}
                title={`סיבוב #${history.length - idx}: ${num}`}
              >
                {num}
              </div>
            );
          })}
        </div>

        {/* Header Action Badges */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onToggleLaPartage}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-all ${
              laPartage
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
            title="חוק La Partage: החזר 50% על הימורים שווים כשהכדור נופל על 0"
          >
            La Partage: {laPartage ? 'פעיל' : 'כבוי'}
          </button>
          <button
            onClick={onOpenHistoryModal}
            className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="היסטוריה מלאה"
          >
            היסטוריה
          </button>
          <button
            onClick={onOpenRules}
            className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="חוקים ותשלומים"
          >
            חוקים
          </button>
        </div>
      </div>

      {/* Lower compact row: Hot / Cold + Mini Stats Progress Bars */}
      <div className="flex items-center justify-between gap-3 text-[10px] pt-1 border-t border-slate-800/80">
        {/* Hot numbers mini pill */}
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-amber-400 font-bold flex items-center gap-0.5">
            <span>🔥</span> חמים:
          </span>
          <div className="flex items-center gap-1">
            {statistics.hotNumbers.map((num) => {
              const info = NUMBERS_INFO[num];
              const hits = statistics.frequencyMap[num] || 0;
              return (
                <span
                  key={`hot-${num}`}
                  className={`px-1 py-0.2 rounded text-[10px] font-mono font-bold text-white ${
                    info.color === 'red' ? 'bg-red-700' : info.color === 'black' ? 'bg-zinc-800' : 'bg-emerald-700'
                  }`}
                  title={`${num} הופיע ${hits} פעמים`}
                >
                  {num} <span className="opacity-75 text-[8px]">({hits})</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Cold numbers mini pill */}
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-cyan-400 font-bold flex items-center gap-0.5">
            <span>❄️</span> קרים:
          </span>
          <div className="flex items-center gap-1">
            {statistics.coldNumbers.map((num) => {
              const info = NUMBERS_INFO[num];
              return (
                <span
                  key={`cold-${num}`}
                  className={`px-1 py-0.2 rounded text-[10px] font-mono font-bold text-white ${
                    info.color === 'red' ? 'bg-red-800/80' : info.color === 'black' ? 'bg-zinc-800' : 'bg-emerald-800'
                  }`}
                  title={`${num} טרם הופיע`}
                >
                  {num}
                </span>
              );
            })}
          </div>
        </div>

        {/* Red / Black Mini Proportion Bar */}
        <div className="flex items-center gap-1.5 w-32 shrink-0">
          <span className="text-red-400 font-mono font-bold text-[9px]">{redPct}%</span>
          <div className="flex-1 h-1.5 rounded-full overflow-hidden flex bg-slate-800">
            <div style={{ width: `${redPct}%` }} className="bg-red-600" />
            <div style={{ width: `${greenPct}%` }} className="bg-emerald-500" />
            <div style={{ width: `${blackPct}%` }} className="bg-zinc-700" />
          </div>
          <span className="text-slate-300 font-mono font-bold text-[9px]">{blackPct}%</span>
        </div>

        {/* Even / Odd Mini Proportion Bar */}
        <div className="flex items-center gap-1.5 w-28 shrink-0">
          <span className="text-amber-400 font-mono font-bold text-[9px]">{evenPct}%</span>
          <div className="flex-1 h-1.5 rounded-full overflow-hidden flex bg-slate-800">
            <div style={{ width: `${evenPct}%` }} className="bg-amber-500" />
            <div style={{ width: `${oddPct}%` }} className="bg-amber-800" />
          </div>
          <span className="text-amber-300 font-mono font-bold text-[9px]">{oddPct}%</span>
        </div>
      </div>
    </div>
  );
};
