import React, { useState } from 'react';
import { BettingPlanConfig, BettingPlanRuntime } from '../types/roulette';

interface AutoplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStart: (count: number) => void;
  currentBet: number;
  balance: number;
  activePlan?: BettingPlanConfig | null;
  planRuntime?: BettingPlanRuntime | null;
}

export const AutoplayModal: React.FC<AutoplayModalProps> = ({
  isOpen,
  onClose,
  onStart,
  currentBet,
  balance,
  activePlan,
  planRuntime,
}) => {
  const [rounds, setRounds] = useState<number>(10);
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  const quickPresets = [5, 10, 20, 50, 100];
  const totalCost = currentBet * rounds;

  const handleStart = () => {
    if (rounds <= 0) {
      setErrorMsg('נא להזין מספר סיבובים הגדול מ-0');
      return;
    }
    if (currentBet === 0) {
      setErrorMsg('נא להניח הימורים על השולחן לפני הפעלת סיבובים אוטומטיים');
      return;
    }
    setErrorMsg('');
    onStart(rounds);
    onClose();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (isNaN(val)) {
      setRounds(1);
    } else {
      setRounds(Math.max(1, Math.min(500, val)));
    }
    setErrorMsg('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-5 shadow-2xl relative flex flex-col gap-4 text-slate-100"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚙️</span>
            <h3 className="font-serif font-black text-amber-300 text-lg">
              הגדרת סיבובים אוטומטיים
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-300 leading-relaxed">
          {activePlan?.enabled
            ? 'תוכנית ההימורים שלך פעילה! הסיבובים האוטומטיים יתנהלו אוטומטית לפי חוקי התוכנית (שינוי סכום, הוספה/הורדה של מספרים וכללי הזכייה).'
            : 'בחר או רשום את כמות הסיבובים שברצונך שהמשחק יבצע באופן אוטומטי עם ההימורים הקיימים על השולחן.'}
        </p>

        {/* Active Betting Plan Summary */}
        {activePlan?.enabled && planRuntime && (
          <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-xl p-2.5 flex flex-col gap-1 text-[11px]">
            <div className="flex items-center justify-between font-bold text-emerald-300">
              <span>📋 תוכנית הימורים פעילה</span>
              <span className="font-mono">
                {planRuntime.activeNumbers.length} מספרים · ${planRuntime.currentStake}/מספר
              </span>
            </div>
            <div className="text-slate-300 flex flex-wrap gap-x-3 gap-y-0.5">
              <span>
                שינוי אחרי {activePlan.lossTriggerRounds} סיבובים: x{activePlan.betMultiplier}
                {activePlan.numberChangeMode === 'add'
                  ? ` + ${activePlan.numberChangeCount} מספרים`
                  : activePlan.numberChangeMode === 'remove'
                  ? ` - ${activePlan.numberChangeCount} מספרים`
                  : ''}
              </span>
              <span>
                בזכייה (כל {activePlan.winTriggerRounds}):{' '}
                {activePlan.resetToBaseOnWin ? 'איפוס לבסיס' : 'המשך'}
                {activePlan.reduceBaseOnWinPercent > 0
                  ? ` · הקטנת בסיס ב-${activePlan.reduceBaseOnWinPercent}%`
                  : ''}
              </span>
            </div>
          </div>
        )}

        {/* Manual Number Input */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-400">
            כמות סיבובים מבוקשת:
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRounds((prev) => Math.max(1, prev - 1))}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-lg border border-slate-700 flex items-center justify-center transition-colors"
            >
              -
            </button>

            <input
              type="number"
              min={1}
              max={500}
              value={rounds}
              onChange={handleInputChange}
              className="flex-1 h-10 bg-slate-950 border border-amber-500/50 rounded-xl text-center font-mono font-black text-xl text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
              autoFocus
            />

            <button
              type="button"
              onClick={() => setRounds((prev) => Math.min(500, prev + 1))}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-lg border border-slate-700 flex items-center justify-center transition-colors"
            >
              +
            </button>
          </div>
        </div>

        {/* Quick Selection Presets */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] text-slate-400">בחירה מהירה:</span>
          <div className="grid grid-cols-5 gap-1.5">
            {quickPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setRounds(preset);
                  setErrorMsg('');
                }}
                className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                  rounds === preset
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/30'
                    : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Cost Estimation */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-1 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>הימור לסיבוב בודד:</span>
            <span className="font-mono font-bold text-slate-200">${currentBet.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>סה״כ עלות צפויה ({rounds} סיבובים):</span>
            <span className={`font-mono font-bold ${totalCost > balance ? 'text-red-400' : 'text-amber-300'}`}>
              ${totalCost.toLocaleString()}
            </span>
          </div>
          {totalCost > balance && (
            <span className="text-[10px] text-amber-400/90 mt-1">
              שים לב: היתרה תספיק לחלק מהסיבובים. המשחק ייעצר אוטומטית אם היתרה תסתיים.
            </span>
          )}
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="p-2 bg-red-950/60 border border-red-500/50 rounded-lg text-xs text-red-300 text-center font-medium">
            {errorMsg}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleStart}
            disabled={currentBet === 0}
            className="flex-1 py-2.5 rounded-xl font-serif font-black text-xs uppercase tracking-wide bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-lg shadow-amber-500/30 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            הפעל {rounds} סיבובים אוטומטיים ▶
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
          >
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
};
