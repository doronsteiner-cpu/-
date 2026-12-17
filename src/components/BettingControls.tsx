import React, { useState, useEffect } from 'react';
import { CHIP_VALUES } from '../game/rouletteRules';
import { BettingPlanConfig, BettingPlanRuntime } from '../types/roulette';
import { AutoplayModal } from './AutoplayModal';

interface BettingControlsProps {
  balance: number;
  totalBet: number;
  lastWin: number;
  selectedChip: number;
  onSelectChip: (value: number) => void;
  onSpin: () => void;
  onClearBets: () => void;
  onUndoLastBet: () => void;
  onDoubleBets: () => void;
  onRebet: () => void;
  canRebet: boolean;
  isSpinning: boolean;
  onStopSpin?: () => void;
  quickMode: boolean;
  onToggleQuickMode: () => void;
  onRefillBalance: () => void;
  autoPlayCount: number;
  onStartAutoPlay: (count: number) => void;
  onStopAutoPlay: () => void;
  activePlan?: BettingPlanConfig | null;
  planRuntime?: BettingPlanRuntime | null;
  onOpenBettingPlan?: () => void;
  onDisableBettingPlan?: () => void;
  openAutoplayTrigger?: number;
  embedded?: boolean;
}

export const BettingControls: React.FC<BettingControlsProps> = ({
  balance,
  totalBet,
  lastWin,
  selectedChip,
  onSelectChip,
  onSpin,
  onClearBets,
  onUndoLastBet,
  onDoubleBets,
  onRebet,
  canRebet,
  isSpinning,
  onStopSpin,
  quickMode,
  onToggleQuickMode,
  onRefillBalance,
  autoPlayCount,
  onStartAutoPlay,
  onStopAutoPlay,
  activePlan,
  planRuntime,
  onOpenBettingPlan,
  onDisableBettingPlan,
  openAutoplayTrigger = 0,
  embedded = false,
}) => {
  const getChipColors = (value: number) => {
    switch (value) {
      case 1:
        return 'from-blue-600 to-blue-800 border-blue-300 text-white shadow-blue-600/40';
      case 5:
        return 'from-red-600 to-red-800 border-red-300 text-white shadow-red-600/40';
      case 25:
        return 'from-emerald-600 to-emerald-800 border-emerald-300 text-white shadow-emerald-600/40';
      case 100:
        return 'from-zinc-800 to-zinc-950 border-zinc-400 text-white shadow-zinc-800/40';
      case 500:
        return 'from-purple-700 to-purple-950 border-purple-300 text-white shadow-purple-700/40';
      case 1000:
        return 'from-amber-400 to-amber-600 border-amber-200 text-slate-950 shadow-amber-400/50 font-black';
      default:
        return 'from-slate-600 to-slate-800 border-slate-300 text-white';
    }
  };

  const [isAutoplayModalOpen, setIsAutoplayModalOpen] = useState(false);

  useEffect(() => {
    if (openAutoplayTrigger > 0) {
      setIsAutoplayModalOpen(true);
    }
  }, [openAutoplayTrigger]);

  const hasBets = totalBet > 0;
  const canSpin = hasBets && !isSpinning;

  return (
    <div
      className={
        embedded
          ? 'bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 py-1.5 shadow-md select-none'
          : 'bg-slate-950 border-t border-slate-800 p-3 shadow-2xl select-none'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Financial Balances */}
        <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 shrink-0">
          {/* Balance */}
          <div className="flex flex-col">
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">
              יתרה
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-black text-sm text-emerald-400 tracking-tight">
                ${balance.toLocaleString()}
              </span>
              <button
                onClick={onRefillBalance}
                disabled={isSpinning}
                className="px-1 py-0.2 rounded text-[9px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                title="טעינת יתרה נוספת ($1,000)"
              >
                +טען
              </button>
            </div>
          </div>

          <div className="h-6 w-[1px] bg-slate-800" />

          {/* Current Bet */}
          <div className="flex flex-col">
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">
              הימור
            </span>
            <span className="font-mono font-black text-sm text-amber-400 tracking-tight">
              ${totalBet.toLocaleString()}
            </span>
          </div>

          <div className="h-6 w-[1px] bg-slate-800" />

          {/* Last Win */}
          <div className="flex flex-col">
            <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">
              זכייה
            </span>
            <span
              className={`font-mono font-black text-sm tracking-tight ${
                lastWin > 0 ? 'text-yellow-300 animate-pulse' : 'text-slate-500'
              }`}
            >
              ${lastWin.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Center: Casino Chips Rack */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1 shrink-0">
          {CHIP_VALUES.map((val) => {
            const isSelected = selectedChip === val;
            return (
              <button
                key={val}
                onClick={() => onSelectChip(val)}
                disabled={isSpinning}
                className={`relative flex flex-col items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br border border-dashed shadow transition-all duration-150 transform disabled:opacity-50 ${getChipColors(
                  val
                )} ${
                  isSelected
                    ? '-translate-y-1 ring-2 ring-yellow-400 ring-offset-1 ring-offset-slate-950 scale-110 shadow-md'
                    : 'hover:-translate-y-0.5 opacity-90 hover:opacity-100'
                }`}
                title={`בחר ז'יטון $${val}`}
                aria-label={`בחר ז'יטון $${val}`}
              >
                <div className="w-5 h-5 rounded-full border border-white/40 flex items-center justify-center">
                  <span className="text-[9px] font-mono font-bold leading-none">
                    {val >= 1000 ? `${val / 1000}k` : val}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Action Buttons & Spin / Stop */}
        <div className="flex items-center gap-1.5 shrink-0 justify-end flex-wrap">
          {/* Bet Utility buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={onClearBets}
              disabled={isSpinning || !hasBets}
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors disabled:opacity-40"
              title="נקה את כל ההימורים"
            >
              נקה
            </button>
            <button
              onClick={onUndoLastBet}
              disabled={isSpinning || !hasBets}
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors disabled:opacity-40"
              title="בטל הימור אחרון"
            >
              בטל
            </button>
            <button
              onClick={onDoubleBets}
              disabled={isSpinning || !hasBets || balance < totalBet}
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-amber-300 border border-slate-800 transition-colors disabled:opacity-40"
              title="הכפל את כל ההימורים פי 2"
            >
              2x
            </button>
            {canRebet && (
              <button
                onClick={onRebet}
                disabled={isSpinning}
                className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 border border-slate-800 transition-colors"
                title="חזור על הימורי הסיבוב הקודם"
              >
                שחזר
              </button>
            )}
          </div>

          {/* Quick Spin toggle */}
          <button
            onClick={onToggleQuickMode}
            className={`px-1.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
              quickMode
                ? 'bg-amber-950/60 text-amber-300 border-amber-500/50'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
            title="מצב סיבוב מהיר"
          >
            ⚡ מהיר
          </button>

          {/* Betting Plan Builder Button */}
          {onOpenBettingPlan && (
            <button
              onClick={onOpenBettingPlan}
              disabled={isSpinning}
              data-testid="betting-plan-button"
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all disabled:opacity-40 flex items-center gap-1 ${
                activePlan?.enabled
                  ? 'bg-emerald-900/70 hover:bg-emerald-800/80 text-emerald-200 border-emerald-400/60 shadow-sm shadow-emerald-500/20'
                  : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-800 hover:border-amber-500/50'
              }`}
              title="בנה תוכנית הימורים מתקדמת (בחירת מספרים, הכפלות, הוספה/הסרה, כללי זכייה)"
            >
              <span>📋</span>
              <span>{activePlan?.enabled ? 'תוכנית ✓' : 'תוכנית הימורים'}</span>
            </button>
          )}

          {/* Autoplay button */}
          {autoPlayCount > 0 ? (
            <button
              onClick={onStopAutoPlay}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-red-600 hover:bg-red-500 text-white transition-colors animate-pulse flex items-center gap-1"
              title="עצור סיבובים אוטומטיים"
            >
              <span>⏹</span>
              <span>עצור ({autoPlayCount})</span>
            </button>
          ) : (
            <button
              onClick={() => setIsAutoplayModalOpen(true)}
              disabled={isSpinning || !hasBets}
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-800 hover:border-amber-500/50 transition-colors disabled:opacity-40 flex items-center gap-1"
              title="הגדרת סיבובים אוטומטיים"
            >
              <span>⚙️</span>
              <span>אוטו...</span>
            </button>
          )}

          {/* Main Spin / Stop CTA Button */}
          {isSpinning ? (
            <button
              onClick={onStopSpin}
              data-testid="stop-button"
              className="px-4 py-1.5 rounded-xl font-serif font-black text-xs tracking-wider uppercase transition-all duration-150 transform shadow-lg bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white shadow-red-600/50 hover:scale-105 active:scale-95 animate-pulse flex items-center gap-1.5 cursor-pointer"
              title="עצור את סיבוב הגלגל מיידית"
            >
              <span className="w-2 h-2 rounded-sm bg-white" />
              <span>עצור גלגל</span>
            </button>
          ) : (
            <button
              onClick={onSpin}
              disabled={!canSpin}
              data-testid="spin-button"
              className={`px-5 py-1.5 rounded-xl font-serif font-black text-xs tracking-wider uppercase transition-all duration-200 transform shadow-md ${
                canSpin
                  ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-yellow-500/40 hover:scale-105 active:scale-95 animate-pulse'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              סובב (Spin)
            </button>
          )}
        </div>
      </div>

      {/* Compact Active Betting Plan Status Strip */}
      {activePlan?.enabled && planRuntime && (
        <div
          data-testid="active-plan-strip"
          className="mt-1.5 pt-1 border-t border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-[11px]"
        >
          <div className="flex flex-wrap items-center gap-2 text-emerald-200">
            <span className="font-bold text-emerald-400">📋 תוכנית פעילה:</span>
            <span className="font-mono bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-700">
              {planRuntime.activeNumbers.length} מספרים ({planRuntime.activeNumbers.slice(0, 6).join(',')}
              {planRuntime.activeNumbers.length > 6 ? '...' : ''})
            </span>
            <span className="font-mono bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-700 text-amber-300">
              ${planRuntime.currentStake}/מספר (בסיס: ${planRuntime.currentBaseStake})
            </span>
            <span className="text-slate-300">
              {planRuntime.lastActionNote}
            </span>
          </div>
          {onDisableBettingPlan && (
            <button
              onClick={onDisableBettingPlan}
              disabled={isSpinning}
              className="px-2 py-0.5 rounded bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-800/50 text-[10px] font-bold disabled:opacity-40"
              title="כבה תוכנית הימורים"
            >
              ✕ בטל תוכנית
            </button>
          )}
        </div>
      )}

      {/* Autoplay Configuration Window */}
      <AutoplayModal
        isOpen={isAutoplayModalOpen}
        onClose={() => setIsAutoplayModalOpen(false)}
        onStart={(count) => {
          onStartAutoPlay(count);
          setIsAutoplayModalOpen(false);
        }}
        currentBet={totalBet}
        balance={balance}
        activePlan={activePlan}
        planRuntime={planRuntime}
      />
    </div>
  );
};
