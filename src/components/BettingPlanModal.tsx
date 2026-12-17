import React, { useEffect, useState } from 'react';
import { BettingPlanConfig, PlanNumberChangeMode } from '../types/roulette';
import { RED_NUMBERS } from '../game/rouletteRules';
import { DEFAULT_BETTING_PLAN } from '../game/bettingPlan';

interface BettingPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: BettingPlanConfig | null;
  hotNumbers: number[];
  tableSelectedNumbers: number[];
  balance: number;
  onApplyPlan: (plan: BettingPlanConfig, openAutoplay: boolean) => void;
  onDisablePlan: () => void;
}

export const BettingPlanModal: React.FC<BettingPlanModalProps> = ({
  isOpen,
  onClose,
  currentPlan,
  hotNumbers,
  tableSelectedNumbers,
  balance,
  onApplyPlan,
  onDisablePlan,
}) => {
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>(
    DEFAULT_BETTING_PLAN.selectedNumbers
  );
  const [initialStake, setInitialStake] = useState<number>(
    DEFAULT_BETTING_PLAN.initialStake
  );
  const [lossTriggerRounds, setLossTriggerRounds] = useState<number>(
    DEFAULT_BETTING_PLAN.lossTriggerRounds
  );
  const [betMultiplier, setBetMultiplier] = useState<number>(
    DEFAULT_BETTING_PLAN.betMultiplier
  );
  const [numberChangeMode, setNumberChangeMode] = useState<PlanNumberChangeMode>(
    DEFAULT_BETTING_PLAN.numberChangeMode
  );
  const [numbersToChange, setNumbersToChange] = useState<number[]>(
    DEFAULT_BETTING_PLAN.numbersToChange
  );
  const [numberChangeCount, setNumberChangeCount] = useState<number>(
    DEFAULT_BETTING_PLAN.numberChangeCount
  );
  const [resetToBaseOnWin, setResetToBaseOnWin] = useState<boolean>(
    DEFAULT_BETTING_PLAN.resetToBaseOnWin
  );
  const [resetNumbersOnWin, setResetNumbersOnWin] = useState<boolean>(
    DEFAULT_BETTING_PLAN.resetNumbersOnWin
  );
  const [winTriggerRounds, setWinTriggerRounds] = useState<number>(
    DEFAULT_BETTING_PLAN.winTriggerRounds
  );
  const [reduceBaseOnWinPercent, setReduceBaseOnWinPercent] = useState<number>(
    DEFAULT_BETTING_PLAN.reduceBaseOnWinPercent
  );
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const src = currentPlan || DEFAULT_BETTING_PLAN;
    setSelectedNumbers(src.selectedNumbers);
    setInitialStake(src.initialStake);
    setLossTriggerRounds(src.lossTriggerRounds);
    setBetMultiplier(src.betMultiplier);
    setNumberChangeMode(src.numberChangeMode);
    setNumbersToChange(src.numbersToChange);
    setNumberChangeCount(src.numberChangeCount);
    setResetToBaseOnWin(src.resetToBaseOnWin);
    setResetNumbersOnWin(src.resetNumbersOnWin);
    setWinTriggerRounds(src.winTriggerRounds);
    setReduceBaseOnWinPercent(src.reduceBaseOnWinPercent);
    setErrorMsg('');
  }, [isOpen, currentPlan]);

  if (!isOpen) return null;

  const toggleMainNumber = (num: number) => {
    setErrorMsg('');
    setSelectedNumbers((prev) =>
      prev.includes(num)
        ? prev.filter((n) => n !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const toggleChangePoolNumber = (num: number) => {
    setNumbersToChange((prev) =>
      prev.includes(num)
        ? prev.filter((n) => n !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const pickRandom5 = () => {
    const pool = Array.from({ length: 37 }, (_, i) => i);
    const chosen: number[] = [];
    while (chosen.length < 5 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool.splice(idx, 1)[0]);
    }
    setSelectedNumbers(chosen.sort((a, b) => a - b));
    setErrorMsg('');
  };

  const firstRoundCost = selectedNumbers.length * Math.max(1, initialStake);

  const buildConfig = (): BettingPlanConfig | null => {
    if (selectedNumbers.length === 0) {
      setErrorMsg('נא לבחור לפחות מספר אחד בתוכנית.');
      return null;
    }
    if (initialStake < 1 || isNaN(initialStake)) {
      setErrorMsg('סכום ההימור ההתחלתי חייב להיות לפחות $1.');
      return null;
    }
    if (firstRoundCost > balance) {
      setErrorMsg(
        `היתרה הנוכחית ($${balance.toLocaleString()}) קטנה מעלות הסיבוב הראשון ($${firstRoundCost.toLocaleString()}).`
      );
      return null;
    }

    return {
      enabled: true,
      selectedNumbers,
      initialStake: Math.max(1, Math.round(initialStake)),
      lossTriggerRounds: Math.max(1, Math.round(lossTriggerRounds || 1)),
      betMultiplier: betMultiplier > 0 ? betMultiplier : 1,
      numberChangeMode,
      numbersToChange,
      numberChangeCount: Math.max(1, Math.round(numberChangeCount || 1)),
      resetToBaseOnWin,
      resetNumbersOnWin,
      winTriggerRounds: Math.max(1, Math.round(winTriggerRounds || 1)),
      reduceBaseOnWinPercent: Math.min(
        95,
        Math.max(0, Math.round(reduceBaseOnWinPercent || 0))
      ),
    };
  };

  const handleSubmit = (openAutoplay: boolean) => {
    const cfg = buildConfig();
    if (!cfg) return;
    onApplyPlan(cfg, openAutoplay);
    onClose();
  };

  const getNumBg = (num: number) => {
    if (num === 0) return 'bg-emerald-700 hover:bg-emerald-600';
    return RED_NUMBERS.has(num)
      ? 'bg-red-700 hover:bg-red-600'
      : 'bg-zinc-800 hover:bg-zinc-700';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 select-none"
      onClick={onClose}
    >
      <div
        data-testid="betting-plan-modal"
        className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-slate-800 px-5 py-3 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">📋</span>
            <div>
              <h3 className="font-serif font-black text-amber-300 text-base sm:text-lg leading-tight">
                בניית תוכנית הימורים חכמה
              </h3>
              <p className="text-[11px] text-slate-400">
                פועלת הן במשחק ידני והן בסיבובים אוטומטיים (כפתור אוטו)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="סגור"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {/* SECTION 1: Number Selection */}
          <section className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center">
                  1
                </span>
                <h4 className="font-bold text-sm text-amber-200">
                  בחירת המספרים ({selectedNumbers.length} נבחרו)
                </h4>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={pickRandom5}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                >
                  🎲 5 אקראיים
                </button>
                {hotNumbers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNumbers([...hotNumbers].sort((a, b) => a - b));
                      setErrorMsg('');
                    }}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
                  >
                    🔥 מספרים חמים
                  </button>
                )}
                {tableSelectedNumbers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNumbers([...tableSelectedNumbers].sort((a, b) => a - b));
                      setErrorMsg('');
                    }}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-700/50"
                  >
                    📥 טען מהשולחן
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedNumbers([])}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-300 border border-slate-700"
                >
                  נקה
                </button>
              </div>
            </div>

            {/* 0 - 36 Grid */}
            <div className="grid grid-cols-10 sm:grid-cols-13 gap-1">
              {Array.from({ length: 37 }, (_, num) => {
                const isSelected = selectedNumbers.includes(num);
                return (
                  <button
                    key={`plan-num-${num}`}
                    type="button"
                    onClick={() => toggleMainNumber(num)}
                    data-testid={`plan-num-${num}`}
                    className={`h-8 rounded-lg font-mono font-bold text-xs text-white transition-all border ${getNumBg(
                      num
                    )} ${
                      isSelected
                        ? 'ring-2 ring-yellow-400 border-yellow-300 scale-105 shadow-md shadow-yellow-500/30'
                        : 'border-slate-700/60 opacity-65 hover:opacity-100'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 2: Initial Stake & Progression After N Spins */}
          <section className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center">
                2
              </span>
              <h4 className="font-bold text-sm text-amber-200">
                סכום הימור התחלתי ושינויים אחרי סיבובים ללא זכייה
              </h4>
            </div>

            {/* Initial stake & trigger rounds */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-300">
                  סכום הימור התחלתי למספר ($):
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 5, 10, 25, 100].map((val) => (
                    <button
                      key={`stake-${val}`}
                      type="button"
                      onClick={() => {
                        setInitialStake(val);
                        setErrorMsg('');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                        initialStake === val
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={initialStake}
                    onChange={(e) =>
                      setInitialStake(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                    className="w-20 h-7 bg-slate-950 border border-amber-500/40 rounded-lg text-center font-mono font-bold text-xs text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </div>
                <span className="text-[11px] text-slate-400">
                  סה״כ סיבוב ראשון:{' '}
                  <strong className="text-emerald-400 font-mono">
                    ${firstRoundCost.toLocaleString()}
                  </strong>
                </span>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-300">
                  אחרי כמה סיבובי גלגל לבצע שינויים (ללא זכייה):
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={`loss-r-${r}`}
                      type="button"
                      onClick={() => setLossTriggerRounds(r)}
                      className={`w-8 h-8 rounded-lg text-xs font-mono font-bold border transition-all ${
                        lossTriggerRounds === r
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={lossTriggerRounds}
                    onChange={(e) =>
                      setLossTriggerRounds(
                        Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1))
                      )
                    }
                    className="w-16 h-8 bg-slate-950 border border-amber-500/40 rounded-lg text-center font-mono font-bold text-xs text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </div>
                <span className="text-[11px] text-slate-400">
                  השינויים יופעלו כל {lossTriggerRounds} סיבובים ללא זכייה
                </span>
              </div>
            </div>

            {/* 2a: Multiplier */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-300">
                  א. פי כמה להעלות את סכום ההימור:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 1.5, 2, 3, 4].map((mult) => (
                    <button
                      key={`mult-${mult}`}
                      type="button"
                      onClick={() => setBetMultiplier(mult)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                        betMultiplier === mult
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {mult === 1 ? 'ללא (x1)' : `x${mult}`}
                    </button>
                  ))}
                  <input
                    type="number"
                    step="0.25"
                    min={1}
                    max={20}
                    value={betMultiplier}
                    onChange={(e) =>
                      setBetMultiplier(Math.max(1, parseFloat(e.target.value) || 1))
                    }
                    className="w-16 h-7 bg-slate-950 border border-amber-500/40 rounded-lg text-center font-mono font-bold text-xs text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                </div>
              </div>
            </div>

            {/* 2b: Add or Remove Selected Numbers */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-300">
                  ב. הוספה או הורדה של מספרים נבחרים:
                </span>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'ללא שינוי' },
                      { id: 'add', label: '+ הוסף מספרים' },
                      { id: 'remove', label: '- הורד מספרים' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNumberChangeMode(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                        numberChangeMode === opt.id
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {numberChangeMode !== 'none' && (
                <div className="flex flex-col gap-2 pt-1.5 border-t border-slate-800">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] text-slate-300">
                      כמה מספרים {numberChangeMode === 'add' ? 'להוסיף' : 'להוריד'} בכל שינוי:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((cnt) => (
                        <button
                          key={`cnt-${cnt}`}
                          type="button"
                          onClick={() => setNumberChangeCount(cnt)}
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-bold border ${
                            numberChangeCount === cnt
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {numberChangeMode === 'add'
                          ? 'מספרים ספציפיים להוספה (אופציונלי — אם ריק, יוסיף אקראית):'
                          : 'מספרים ספציפיים להסרה (אופציונלי — אם ריק, יסיר מהסוף, תמיד ישאיר לפחות 1):'}
                      </span>
                      {numbersToChange.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setNumbersToChange([])}
                          className="text-[10px] text-amber-400 hover:underline"
                        >
                          נקה רשימה
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-10 sm:grid-cols-13 gap-1">
                      {Array.from({ length: 37 }, (_, num) => {
                        const inPool = numbersToChange.includes(num);
                        return (
                          <button
                            key={`pool-num-${num}`}
                            type="button"
                            onClick={() => toggleChangePoolNumber(num)}
                            className={`h-6 rounded text-[10px] font-mono font-bold text-white border transition-all ${getNumBg(
                              num
                            )} ${
                              inPool
                                ? 'ring-2 ring-cyan-400 border-cyan-300 opacity-100'
                                : 'border-slate-700/50 opacity-50 hover:opacity-90'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SECTION 3: On Win Rules */}
          <section className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center">
                3
              </span>
              <h4 className="font-bold text-sm text-emerald-300">
                מה קורה בזמן זכייה
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* 3a: Reset to Base */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <span className="text-xs font-bold text-emerald-300">
                  א. להוריד לסכום הבסיסי:
                </span>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resetToBaseOnWin}
                    onChange={(e) => setResetToBaseOnWin(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500 rounded"
                  />
                  <span>החזר לסכום הבסיסי בזכייה</span>
                </label>
                {resetToBaseOnWin && (
                  <label className="flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resetNumbersOnWin}
                      onChange={(e) => setResetNumbersOnWin(e.target.checked)}
                      className="w-3.5 h-3.5 accent-emerald-500 rounded"
                    />
                    <span>החזר גם את המספרים ההתחלתיים</span>
                  </label>
                )}
              </div>

              {/* 3b: Win trigger rounds */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <span className="text-xs font-bold text-emerald-300">
                  ב. אחרי כמה זכיות לבצע שינויים:
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((w) => (
                    <button
                      key={`win-r-${w}`}
                      type="button"
                      onClick={() => setWinTriggerRounds(w)}
                      className={`w-8 h-8 rounded-lg text-xs font-mono font-bold border ${
                        winTriggerRounds === w
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={winTriggerRounds}
                    onChange={(e) =>
                      setWinTriggerRounds(
                        Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1))
                      )
                    }
                    className="w-14 h-8 bg-slate-950 border border-emerald-500/40 rounded-lg text-center font-mono font-bold text-xs text-emerald-300"
                  />
                </div>
                <span className="text-[10px] text-slate-400">
                  {winTriggerRounds === 1
                    ? 'מיידית בכל זכייה'
                    : `אחרי ${winTriggerRounds} זכיות`}
                </span>
              </div>

              {/* 3c: Reduce Base by Percentage */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <span className="text-xs font-bold text-emerald-300">
                  ג. להוריד את הסכום הבסיסי באחוזים:
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  {[0, 10, 20, 25, 50].map((pct) => (
                    <button
                      key={`pct-${pct}`}
                      type="button"
                      onClick={() => setReduceBaseOnWinPercent(pct)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border ${
                        reduceBaseOnWinPercent === pct
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {pct === 0 ? 'ללא' : `${pct}%`}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={95}
                    value={reduceBaseOnWinPercent}
                    onChange={(e) =>
                      setReduceBaseOnWinPercent(
                        Math.min(95, Math.max(0, parseInt(e.target.value, 10) || 0))
                      )
                    }
                    className="w-14 h-7 bg-slate-950 border border-emerald-500/40 rounded-lg text-center font-mono font-bold text-xs text-emerald-300"
                  />
                </div>
                <span className="text-[10px] text-slate-400">
                  {reduceBaseOnWinPercent > 0
                    ? `יקטין את סכום הבסיס ב-${reduceBaseOnWinPercent}% (מינימום $1)`
                    : 'סכום הבסיס נשאר קבוע'}
                </span>
              </div>
            </div>
          </section>

          {errorMsg && (
            <div className="p-2.5 bg-red-950/60 border border-red-500/50 rounded-xl text-xs text-red-200 text-center font-semibold">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 border-t border-slate-800 px-5 py-3 bg-slate-950/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {currentPlan?.enabled && (
              <button
                type="button"
                onClick={() => {
                  onDisablePlan();
                  onClose();
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-700/50 transition-colors"
              >
                השבת תוכנית
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            >
              ביטול
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              data-testid="apply-plan-button"
              className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all"
            >
              ✓ החל תוכנית על השולחן
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              data-testid="apply-plan-autoplay-button"
              className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-lg shadow-amber-500/30 transition-all"
            >
              ⚙️ החל והפעל אוטומטי...
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
