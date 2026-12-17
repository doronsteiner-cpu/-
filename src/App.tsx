import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  BetItem,
  BettingPlanConfig,
  BettingPlanRuntime,
  SpinResult,
  TableStatistics,
} from './types/roulette';
import {
  computeStatistics,
  evaluateSpin,
  generateSeedHistory,
  NUMBERS_INFO,
} from './game/rouletteRules';
import {
  advanceBettingPlan,
  buildPlanBets,
  createInitialPlanRuntime,
} from './game/bettingPlan';
import {
  soundEngine,
  ANNOUNCER_VOICE_PRESETS,
  AnnouncerVoicePreset,
} from './utils/audio';
import { RouletteWheel } from './components/RouletteWheel';
import { RouletteTable } from './components/RouletteTable';
import { Racetrack } from './components/Racetrack';
import { ElectronicBillboard } from './components/ElectronicBillboard';
import { BettingControls } from './components/BettingControls';
import { RulesModal } from './components/RulesModal';
import { HistoryModal } from './components/HistoryModal';
import { BettingPlanModal } from './components/BettingPlanModal';

export default function App() {
  // Game Bankroll & Betting State
  const [balance, setBalance] = useState<number>(1000);
  const [bets, setBets] = useState<BetItem[]>([]);
  const [previousBets, setPreviousBets] = useState<BetItem[]>([]);
  const [selectedChip, setSelectedChip] = useState<number>(25);

  // Spin & Physics State
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [winningNumber, setWinningNumber] = useState<number | null>(null);
  const [lastSpinResult, setLastSpinResult] = useState<SpinResult | null>(null);
  const [showWinBanner, setShowWinBanner] = useState<boolean>(false);
  const [dealerAnnouncement, setDealerAnnouncement] = useState<string>('');

  // Center Screen Enlarged Wheel Modal State
  const [showCenterWheel, setShowCenterWheel] = useState<boolean>(false);
  const [stopRequested, setStopRequested] = useState<boolean>(false);
  const [wheelZoom, setWheelZoom] = useState<number>(1.3); // 130% zoom as requested!

  // History & Statistics
  const [history, setHistory] = useState<number[]>(() => generateSeedHistory(16));
  const [resultsList, setResultsList] = useState<SpinResult[]>([]);
  const [statistics, setStatistics] = useState<TableStatistics>(() =>
    computeStatistics(generateSeedHistory(16))
  );

  // Configuration options
  const [laPartage, setLaPartage] = useState<boolean>(true);
  const [quickMode, setQuickMode] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [voicePreset, setVoicePreset] = useState<AnnouncerVoicePreset>('female-soft');
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('auto');
  const [isVoiceMenuOpen, setIsVoiceMenuOpen] = useState<boolean>(false);
  const [systemVoices, setSystemVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [activeTab, setActiveTab] = useState<'table' | 'racetrack'>('table');

  // Autoplay & Betting Plan
  const [autoPlayRemaining, setAutoPlayRemaining] = useState<number>(0);
  const [bettingPlan, setBettingPlan] = useState<BettingPlanConfig | null>(null);
  const [planRuntime, setPlanRuntime] = useState<BettingPlanRuntime | null>(null);
  const [isBettingPlanOpen, setIsBettingPlanOpen] = useState<boolean>(false);
  const [openAutoplayTrigger, setOpenAutoplayTrigger] = useState<number>(0);

  // Modals
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  const betsRef = useRef(bets);
  betsRef.current = bets;
  const previousBetsRef = useRef(previousBets);
  previousBetsRef.current = previousBets;
  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const isSpinningRef = useRef(isSpinning);
  isSpinningRef.current = isSpinning;
  const autoPlayRemainingRef = useRef(autoPlayRemaining);
  autoPlayRemainingRef.current = autoPlayRemaining;
  const bettingPlanRef = useRef(bettingPlan);
  bettingPlanRef.current = bettingPlan;
  const planRuntimeRef = useRef(planRuntime);
  planRuntimeRef.current = planRuntime;
  const autoReturnTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoPlayTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const voiceMenuRef = useRef<HTMLDivElement | null>(null);

  // Sync mute with sound engine
  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    soundEngine.setVoiceEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    soundEngine.setVoicePreset(voicePreset);
  }, [voicePreset]);

  useEffect(() => {
    soundEngine.setSelectedVoiceURI(selectedVoiceURI);
  }, [selectedVoiceURI]);

  // Load available browser TTS voices for optional specific voice picking
  useEffect(() => {
    const syncVoices = () => {
      const heVoices = soundEngine.getHebrewVoices();
      const all = soundEngine.getAvailableVoices();
      setSystemVoices(heVoices.length > 0 ? heVoices : all.slice(0, 12));
    };
    syncVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
      };
    }
  }, []);

  // Close voice menu on outside click
  useEffect(() => {
    if (!isVoiceMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (voiceMenuRef.current && !voiceMenuRef.current.contains(e.target as Node)) {
        setIsVoiceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isVoiceMenuOpen]);

  // Compute total amount bet on table
  const totalBet = bets.reduce((sum, b) => sum + b.amount, 0);

  // Place a bet on a position
  const handlePlaceBet = (newBet: Omit<BetItem, 'id'>) => {
    if (isSpinning) return;
    if (balance < newBet.amount) {
      soundEngine.playBallFretBounce(0.3);
      return;
    }

    setBalance((prev) => prev - newBet.amount);
    soundEngine.playChipClick();

    setBets((prev) => {
      const existingIdx = prev.findIndex((b) => b.positionKey === newBet.positionKey);
      if (existingIdx !== -1) {
        const copy = [...prev];
        copy[existingIdx] = {
          ...copy[existingIdx],
          amount: copy[existingIdx].amount + newBet.amount,
        };
        return copy;
      }
      return [
        ...prev,
        {
          ...newBet,
          id: `bet-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        },
      ];
    });
  };

  // Place multiple bets (e.g. from Racetrack Call Bets)
  const handlePlaceMultipleBets = (newBets: BetItem[]) => {
    if (isSpinning) return;
    const requiredTotal = newBets.reduce((sum, b) => sum + b.amount, 0);
    if (balance < requiredTotal) {
      soundEngine.playBallFretBounce(0.3);
      return;
    }

    setBalance((prev) => prev - requiredTotal);
    soundEngine.playChipClick();

    setBets((prev) => {
      const copy = [...prev];
      for (const nb of newBets) {
        const existingIdx = copy.findIndex((b) => b.positionKey === nb.positionKey);
        if (existingIdx !== -1) {
          copy[existingIdx] = {
            ...copy[existingIdx],
            amount: copy[existingIdx].amount + nb.amount,
          };
        } else {
          copy.push(nb);
        }
      }
      return copy;
    });
  };

  // Remove a bet from a position
  const handleRemoveBetAtPosition = (positionKey: string) => {
    if (isSpinning) return;
    setBets((prev) => {
      const target = prev.find((b) => b.positionKey === positionKey);
      if (!target) return prev;
      setBalance((b) => b + target.amount);
      soundEngine.playClearChips();
      return prev.filter((b) => b.positionKey !== positionKey);
    });
  };

  // Clear all bets
  const handleClearBets = () => {
    if (isSpinning || bets.length === 0) return;
    setBalance((prev) => prev + totalBet);
    setBets([]);
    soundEngine.playClearChips();
  };

  // Undo last bet
  const handleUndoLastBet = () => {
    if (isSpinning || bets.length === 0) return;
    const last = bets[bets.length - 1];
    setBalance((prev) => prev + last.amount);
    setBets((prev) => prev.slice(0, -1));
    soundEngine.playClearChips();
  };

  // Double all bets (2x)
  const handleDoubleBets = () => {
    if (isSpinning || bets.length === 0) return;
    if (balance < totalBet) return;

    setBalance((prev) => prev - totalBet);
    soundEngine.playChipClick();
    setBets((prev) =>
      prev.map((b) => ({
        ...b,
        amount: b.amount * 2,
      }))
    );
  };

  // Re-bet from previous spin
  const handleRebet = () => {
    if (isSpinning || previousBets.length === 0) return;
    const cost = previousBets.reduce((sum, b) => sum + b.amount, 0);
    if (balance < cost) return;

    setBalance((prev) => prev + totalBet - cost);
    setBets(previousBets);
    soundEngine.playChipClick();
  };

  // Refill balance
  const handleRefillBalance = () => {
    setBalance((prev) => prev + 1000);
    soundEngine.playWin(false);
  };

  // Manual Stop button handler
  const handleManualStop = useCallback(() => {
    if (isSpinningRef.current) {
      setStopRequested(true);
    }
  }, []);

  // Start Spin Handler
  const handleSpin = useCallback(() => {
    if (isSpinningRef.current || betsRef.current.length === 0) return;

    if (autoReturnTimerRef.current) {
      clearTimeout(autoReturnTimerRef.current);
      autoReturnTimerRef.current = null;
    }

    const winning = Math.floor(Math.random() * 37);

    setStopRequested(false);
    setPreviousBets(betsRef.current);
    setShowWinBanner(false);
    setDealerAnnouncement('');
    setWinningNumber(winning);
    setIsSpinning(true);

    // Keep wheel spinning in its natural place (docked)!
    // It only enlarges to the center when user clicks 'גלגל במרכז' or '⤢ הגדל למרכז'.
  }, []);

  // When wheel animation completes
  const handleSpinEnd = useCallback(() => {
    if (winningNumber === null) return;

    // Immediately stop all wheel sounds so only the announcer talks
    soundEngine.stopAllSpinSounds();

    const result = evaluateSpin(betsRef.current, winningNumber, laPartage);

    setBalance((prev) => prev + result.totalWon);

    setHistory((prev) => {
      const nextHist = [winningNumber, ...prev];
      setStatistics(computeStatistics(nextHist));
      return nextHist;
    });

    setLastSpinResult(result);
    setResultsList((prev) => [result, ...prev]);
    setShowWinBanner(true);
    setIsSpinning(false);
    setStopRequested(false);

    // Prepare clear dealer announcement (masculine address, concise & direct)
    const info = NUMBERS_INFO[winningNumber];
    let announceText = '';
    if (result.totalWon > 0) {
      announceText = `זכית ב-$${result.totalWon.toLocaleString()}!`;
    } else if (result.totalBet > 0) {
      announceText = `הפסדת $${result.totalBet.toLocaleString()}. בהצלחה בסיבוב הבא!`;
    } else {
      announceText = `הסיבוב הסתיים.`;
    }

    setDealerAnnouncement(announceText);

    // Soft, clear female voice announcement in Hebrew
    soundEngine.announceSpinResult(
      winningNumber,
      info.color,
      result.netProfit,
      result.totalWon,
      result.totalBet,
      result.laPartageRefund,
      'he'
    );

    if (result.totalWon > 0 && result.netProfit >= 100) {
      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}
    }

    setBets([]);

    // Automatically return enlarged wheel back to its place after spin if open
    if (autoReturnTimerRef.current) {
      clearTimeout(autoReturnTimerRef.current);
    }
    autoReturnTimerRef.current = setTimeout(() => {
      setShowCenterWheel(false);
    }, 2600);

    // Advance Betting Plan if active
    const activePlan = bettingPlanRef.current;
    const currentRuntime = planRuntimeRef.current;
    let nextPlanBets: BetItem[] | null = null;
    let nextPlanCost = 0;

    if (activePlan?.enabled && currentRuntime) {
      const updatedRuntime = advanceBettingPlan(
        activePlan,
        currentRuntime,
        result.totalWon > 0
      );
      setPlanRuntime(updatedRuntime);
      planRuntimeRef.current = updatedRuntime;
      nextPlanBets = buildPlanBets(
        updatedRuntime.activeNumbers,
        updatedRuntime.currentStake
      );
      nextPlanCost = nextPlanBets.reduce((sum, b) => sum + b.amount, 0);
    }

    // Clear any leftover autoplay timeout
    if (autoPlayTimeoutRef.current) {
      clearTimeout(autoPlayTimeoutRef.current);
      autoPlayTimeoutRef.current = null;
    }

    // Autoplay handling - 5 seconds delay between spins
    if (autoPlayRemainingRef.current > 1) {
      setAutoPlayRemaining((prev) => prev - 1);
      autoPlayTimeoutRef.current = setTimeout(() => {
        if (nextPlanBets && nextPlanCost > 0) {
          if (balanceRef.current >= nextPlanCost) {
            setBalance((b) => b - nextPlanCost);
            setBets(nextPlanBets);
            betsRef.current = nextPlanBets;
            soundEngine.playChipClick();
            setTimeout(() => handleSpin(), 450);
          } else {
            setAutoPlayRemaining(0);
            setShowCenterWheel(false);
          }
        } else {
          const prevBets = previousBetsRef.current;
          const prevCost = prevBets.reduce((sum, b) => sum + b.amount, 0);
          if (prevCost > 0 && balanceRef.current >= prevCost) {
            setBalance((b) => b - prevCost);
            setBets(prevBets);
            betsRef.current = prevBets;
            setTimeout(() => handleSpin(), 450);
          } else {
            setAutoPlayRemaining(0);
            setShowCenterWheel(false);
          }
        }
      }, 5000);
    } else {
      if (autoPlayRemainingRef.current === 1) {
        setAutoPlayRemaining(0);
      }
      // In manual mode (or after final autoplay round), stage next plan bets on table automatically if affordable
      if (nextPlanBets && nextPlanCost > 0) {
        const availableAfterWin = balanceRef.current + result.totalWon;
        if (availableAfterWin >= nextPlanCost) {
          setBalance((b) => b - nextPlanCost);
          setBets(nextPlanBets);
          betsRef.current = nextPlanBets;
        }
      }
    }
  }, [winningNumber, laPartage, handleSpin]);

  const handleStartAutoPlay = (count: number) => {
    if (isSpinning || totalBet === 0) return;
    setAutoPlayRemaining(count);
    autoPlayRemainingRef.current = count;
    handleSpin();
  };

  const handleStopAutoPlay = () => {
    if (autoPlayTimeoutRef.current) {
      clearTimeout(autoPlayTimeoutRef.current);
      autoPlayTimeoutRef.current = null;
    }
    setAutoPlayRemaining(0);
    autoPlayRemainingRef.current = 0;
  };

  const handleApplyBettingPlan = (plan: BettingPlanConfig, openAutoplay: boolean) => {
    if (isSpinning) return;
    const runtime = createInitialPlanRuntime(plan);
    const planBets = buildPlanBets(runtime.activeNumbers, runtime.currentStake);
    const cost = planBets.reduce((sum, b) => sum + b.amount, 0);
    const available = balance + totalBet;
    if (available < cost) return;

    setBalance(available - cost);
    setBets(planBets);
    betsRef.current = planBets;
    setBettingPlan(plan);
    bettingPlanRef.current = plan;
    setPlanRuntime(runtime);
    planRuntimeRef.current = runtime;
    soundEngine.playChipClick();

    if (openAutoplay) {
      setOpenAutoplayTrigger((prev) => prev + 1);
    }
  };

  const handleDisableBettingPlan = () => {
    setBettingPlan(null);
    bettingPlanRef.current = null;
    setPlanRuntime(null);
    planRuntimeRef.current = null;
  };

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isRulesOpen || isHistoryOpen || isBettingPlanOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (isSpinningRef.current) {
          handleManualStop();
        } else if (showCenterWheel && !isSpinning) {
          setShowCenterWheel(false);
        } else if (!isSpinningRef.current && betsRef.current.length > 0) {
          handleSpin();
        }
      } else if (e.key === 'Escape') {
        if (isSpinningRef.current) {
          handleManualStop();
        } else if (showCenterWheel && !isSpinning) {
          setShowCenterWheel(false);
        }
      } else if (e.key === 'c' || e.key === 'C') {
        handleClearBets();
      } else if (e.key === 'u' || e.key === 'U') {
        handleUndoLastBet();
      } else if (e.key === 'd' || e.key === 'D') {
        handleDoubleBets();
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMuted((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSpin, isRulesOpen, isHistoryOpen, showCenterWheel, isSpinning]);

  const winInfo = winningNumber !== null ? NUMBERS_INFO[winningNumber] : null;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Top Header Bar */}
      <header className="shrink-0 border-b border-amber-900/30 bg-slate-950/95 px-3 py-1.5 flex items-center justify-between gap-3">
        {/* Brand & Table ID */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-700 p-0.5 shadow-md flex items-center justify-center shrink-0">
            <span className="text-slate-950 font-serif font-black text-[11px]">ER</span>
          </div>
          <div>
            <h1 className="text-sm font-serif font-black tracking-wide text-amber-300 leading-none">
              קזינו רולטה אירופאית
            </h1>
            <span className="text-[9px] text-slate-400 tracking-wider">
              טרמינל אלקטרוני יוקרתי · Monte Carlo Edition
            </span>
          </div>
        </div>

        {/* View Switcher: Table vs Racetrack */}
        <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('table')}
            className={`px-2.5 py-0.5 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'table'
                ? 'bg-amber-500 text-black shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            שולחן הימורים
          </button>
          <button
            onClick={() => setActiveTab('racetrack')}
            className={`px-2.5 py-0.5 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'racetrack'
                ? 'bg-amber-500 text-black shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            מסלול צרפתי (Racetrack)
          </button>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5">
          {/* 130% Zoom Wheel Toggle */}
          <button
            onClick={() => setWheelZoom((prev) => (prev === 1.3 ? 1.0 : 1.3))}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-all ${
              wheelZoom === 1.3
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                : 'bg-slate-900 text-amber-300 border-slate-800 hover:border-amber-500/40'
            }`}
            title="הגדל את הגלגל ב-130% בזמן הסיבוב"
          >
            {wheelZoom === 1.3 ? '🔍 גלגל 130%' : '🔍 גלגל 100%'}
          </button>

          {/* Enlarge Wheel Button */}
          <button
            onClick={() => setShowCenterWheel(true)}
            className="px-2 py-1 rounded-md text-[11px] font-medium bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 border border-amber-800/50 transition-colors"
            title="העבר והגדל את הגלגל במרכז המסך"
          >
            🔍 גלגל במרכז
          </button>

          {/* Sound Mute */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-1.5 rounded-md text-[11px] font-medium border transition-colors ${
              isMuted
                ? 'bg-red-950/40 text-red-300 border-red-800/50'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
            }`}
            title={isMuted ? 'הפעל סאונד' : 'השתק סאונד'}
            aria-label={isMuted ? 'הפעל סאונד' : 'השתק סאונד'}
          >
            {isMuted ? '🔇 מושתק' : '🔊 קול'}
          </button>

          {/* Voice Announcement Toggle */}
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              voiceEnabled
                ? 'bg-amber-950/40 text-amber-300 border-amber-800/50'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
            title="הכרזות קוליות של כרוז הקזינו"
          >
            🗣️ כרוז {voiceEnabled ? 'פעיל' : 'כבוי'}
          </button>

          {/* Voice Type / Tone Selector Button & Popover */}
          <div className="relative" ref={voiceMenuRef}>
            <button
              onClick={() => setIsVoiceMenuOpen((prev) => !prev)}
              data-testid="voice-tone-button"
              className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors flex items-center gap-1 ${
                isVoiceMenuOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                  : 'bg-slate-900 text-amber-200 border-slate-800 hover:border-amber-500/50'
              }`}
              title="בחר סוג וגוון קול לכרוז"
            >
              <span>🎙️</span>
              <span>
                קול:{' '}
                {ANNOUNCER_VOICE_PRESETS.find((p) => p.id === voicePreset)?.label || 'נשי עדין'}
              </span>
              <span className="text-[9px] opacity-80">▾</span>
            </button>

            {isVoiceMenuOpen && (
              <div
                data-testid="voice-tone-menu"
                className="absolute left-0 top-full mt-1.5 w-64 rounded-xl bg-slate-900 border border-amber-500/40 shadow-2xl p-3 z-50 flex flex-col gap-2.5 text-right"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-xs font-bold text-amber-300">
                    🎙️ בחירת סוג / גוון קול הכרוז
                  </span>
                  <button
                    onClick={() => soundEngine.previewVoice(voicePreset, selectedVoiceURI)}
                    data-testid="voice-preview-button"
                    className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold transition-colors"
                    title="השמע דוגמה של הקול הנבחר"
                  >
                    🔊 בדוק קול
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {ANNOUNCER_VOICE_PRESETS.map((preset) => {
                    const active = voicePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => {
                          setVoicePreset(preset.id);
                          soundEngine.setVoicePreset(preset.id);
                          if (!isMuted && voiceEnabled) {
                            soundEngine.previewVoice(preset.id, selectedVoiceURI);
                          }
                        }}
                        data-testid={`voice-preset-${preset.id}`}
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-right flex items-center justify-between transition-all ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white shadow-sm'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="text-xs font-bold">{preset.label}</span>
                          <span className="text-[10px] text-slate-400">{preset.description}</span>
                        </div>
                        {active && <span className="text-amber-400 text-xs font-black">✓</span>}
                      </button>
                    );
                  })}
                </div>

                {systemVoices.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-800 flex flex-col gap-1">
                    <label
                      htmlFor="system-voice-select"
                      className="text-[10px] font-semibold text-slate-400"
                    >
                      קול מערכת ({systemVoices.length} זמינים):
                    </label>
                    <select
                      id="system-voice-select"
                      value={selectedVoiceURI}
                      onChange={(e) => {
                        const uri = e.target.value;
                        setSelectedVoiceURI(uri);
                        soundEngine.setSelectedVoiceURI(uri);
                        if (!isMuted && voiceEnabled) {
                          soundEngine.previewVoice(voicePreset, uri);
                        }
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-amber-400"
                    >
                      <option value="auto">אוטומטי (לפי הגוון הנבחר)</option>
                      {systemVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Play Area */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-2 py-1.5 flex flex-col justify-between gap-2">
        {/* Top Control Bar: Wheel Dock (Left) & Billboard + Full Betting Controls Console (Right) */}
        <div className="shrink-0 flex flex-col lg:flex-row items-stretch gap-2">
          {/* Wheel Showcase Dock (Natural Location) */}
          <div className="shrink-0 flex items-center justify-center bg-slate-900/60 border border-slate-800/80 rounded-xl p-1.5 shadow-md relative group">
            <button
              onClick={() => setShowCenterWheel(true)}
              className="absolute top-1.5 left-1.5 z-10 px-2 py-0.5 rounded text-[9px] font-bold bg-slate-950/80 text-amber-300 border border-amber-500/30 hover:bg-amber-500 hover:text-black transition-all"
              title="הגדל והעבר את הגלגל למרכז המסך"
            >
              ⤢ גלגל במרכז
            </button>

            <RouletteWheel
              isSpinning={isSpinning}
              winningNumber={winningNumber}
              onSpinEnd={handleSpinEnd}
              quickMode={quickMode}
              isCenterModal={false}
              stopRequested={stopRequested}
              zoomScale={1.0}
            />
          </div>

          {/* Right Column: Billboard Dashboard + All Betting Controls in One Consolidated Top Console */}
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
            {/* Compact Electronic Billboard */}
            <ElectronicBillboard
              history={history}
              statistics={statistics}
              winningNumber={winningNumber}
              laPartage={laPartage}
              onToggleLaPartage={() => setLaPartage(!laPartage)}
              onOpenRules={() => setIsRulesOpen(true)}
              onOpenHistoryModal={() => setIsHistoryOpen(true)}
            />

            {/* Live Dealer Announcement Strip - Expanded to Fill Available Free Space */}
            <div
              data-testid="dealer-announcer-bar"
              className={`flex-1 min-h-[76px] px-4 py-2 rounded-xl border flex items-center justify-between gap-3 transition-all shadow-lg ${
                dealerAnnouncement && lastSpinResult && lastSpinResult.totalWon > 0
                  ? 'bg-emerald-950/80 border-emerald-500/60'
                  : 'bg-slate-900/90 border-slate-700'
              }`}
            >
              {dealerAnnouncement && lastSpinResult ? (
                <>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    {/* Flashing Winning Number Badge: Black on Yellow / Red on White / White on Green */}
                    {(() => {
                      const numInfo = lastSpinResult.info;
                      const flashClass =
                        numInfo.color === 'black'
                          ? 'animate-flash-black-on-yellow'
                          : numInfo.color === 'red'
                          ? 'animate-flash-red-on-white'
                          : 'animate-flash-green-zero';
                      const colorLabel =
                        numInfo.color === 'black'
                          ? 'שחור'
                          : numInfo.color === 'red'
                          ? 'אדום'
                          : 'ירוק';
                      return (
                        <div
                          data-testid="announcer-winning-number"
                          className={`shrink-0 px-4 sm:px-5 py-2 rounded-xl border-2 flex items-center gap-2.5 shadow-xl ${flashClass}`}
                        >
                          <span className="font-mono font-black text-3xl sm:text-4xl lg:text-5xl leading-none">
                            {lastSpinResult.number}
                          </span>
                          <span className="text-base sm:text-lg lg:text-xl font-black tracking-wide leading-none">
                            {colorLabel}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Large White Amount Announcement on Existing Background */}
                    <div className="flex flex-col justify-center min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs sm:text-sm">
                        <span>🗣️</span>
                        <span>כרוז:</span>
                      </div>
                      <div
                        data-testid="announcer-amount-text"
                        className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-wide leading-tight break-words"
                      >
                        {dealerAnnouncement}
                      </div>
                      {lastSpinResult.laPartageRefund > 0 && (
                        <div className="text-xs sm:text-sm font-bold text-amber-300 mt-0.5">
                          כולל החזר La Partage: ${lastSpinResult.laPartageRefund.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setDealerAnnouncement('')}
                    className="text-slate-400 hover:text-white px-2 py-1 text-sm shrink-0"
                    title="נקה הכרזה"
                    aria-label="נקה הכרזה"
                  >
                    ✕
                  </button>
                </>
              ) : isSpinning ? (
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-3 h-3 rounded-full bg-amber-400 animate-ping shrink-0" />
                  <div className="flex flex-col justify-center min-w-0">
                    <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs sm:text-sm">
                      <span>🗣️</span>
                      <span>כרוז:</span>
                    </div>
                    <div className="text-lg sm:text-xl lg:text-2xl font-black text-white tracking-wide leading-tight">
                      אין הימורים נוספים — הגלגל מסתובב, בהצלחה!
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="text-2xl shrink-0">🗣️</span>
                  <div className="flex flex-col justify-center min-w-0">
                    <div className="text-amber-400 font-bold text-xs sm:text-sm">
                      כרוז הקזינו:
                    </div>
                    <div className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white tracking-wide leading-tight">
                      {totalBet > 0
                        ? `ההימור שלך על סך $${totalBet.toLocaleString()} מוכן — לחץ על סובב!`
                        : 'הנח ז׳יטונים על השולחן ולחץ על סובב'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Embedded Betting Controls: Balances, Chip Rack, All Buttons & Spin/Stop */}
            <BettingControls
              embedded={true}
              balance={balance}
              totalBet={totalBet}
              lastWin={lastSpinResult?.totalWon ?? 0}
              selectedChip={selectedChip}
              onSelectChip={setSelectedChip}
              onSpin={handleSpin}
              onClearBets={handleClearBets}
              onUndoLastBet={handleUndoLastBet}
              onDoubleBets={handleDoubleBets}
              onRebet={handleRebet}
              canRebet={previousBets.length > 0 && !isSpinning}
              isSpinning={isSpinning}
              onStopSpin={handleManualStop}
              quickMode={quickMode}
              onToggleQuickMode={() => setQuickMode(!quickMode)}
              onRefillBalance={handleRefillBalance}
              autoPlayCount={autoPlayRemaining}
              onStartAutoPlay={handleStartAutoPlay}
              onStopAutoPlay={handleStopAutoPlay}
              activePlan={bettingPlan}
              planRuntime={planRuntime}
              onOpenBettingPlan={() => setIsBettingPlanOpen(true)}
              onDisableBettingPlan={handleDisableBettingPlan}
              openAutoplayTrigger={openAutoplayTrigger}
            />
          </div>
        </div>

        {/* Interactive Betting Arena: Table or Racetrack (Takes Remaining Screen Space Seamlessly) */}
        <div className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
          {activeTab === 'table' ? (
            <RouletteTable
              bets={bets}
              selectedChip={selectedChip}
              onPlaceBet={handlePlaceBet}
              onRemoveBetAtPosition={handleRemoveBetAtPosition}
              winningNumber={winningNumber}
              disabled={isSpinning}
            />
          ) : (
            <Racetrack
              selectedChip={selectedChip}
              onPlaceMultipleBets={handlePlaceMultipleBets}
              disabled={isSpinning}
            />
          )}
        </div>
      </main>

      {/* ========================================================================= */}
      {/* Dramatic Center Screen Enlarged Wheel Modal (Triggered on Spin & Request) */}
      {/* ========================================================================= */}
      {showCenterWheel && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-start sm:justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-300 select-none overflow-y-auto"
          onClick={() => {
            if (!isSpinning) setShowCenterWheel(false);
          }}
        >
          <div
            className="relative flex flex-col items-center justify-center max-w-2xl w-full my-auto py-2"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Status */}
            <div className="mb-3 text-center flex flex-col items-center">
              {isSpinning ? (
                <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/50 shadow-lg shadow-amber-500/20 animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                  <span className="text-amber-300 font-serif font-black text-sm tracking-wide">
                    הרולטה מסתובבת במרכז המסך... Rien ne va plus!
                  </span>
                </div>
              ) : winInfo ? (
                <div className="flex flex-col items-center gap-1">
                  <div className="text-xs uppercase font-bold tracking-widest text-slate-400">
                    תוצאת הסיבוב
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-mono font-black text-lg text-white shadow-lg border-2 ${
                        winInfo.color === 'red'
                          ? 'bg-red-600 border-red-400 shadow-red-500/50'
                          : winInfo.color === 'black'
                          ? 'bg-zinc-900 border-zinc-500 shadow-zinc-500/50'
                          : 'bg-emerald-600 border-emerald-400 shadow-emerald-500/50'
                      }`}
                    >
                      {winInfo.number}
                    </span>
                    <span className="text-xl font-serif font-bold text-white">
                      {winInfo.number === 0
                        ? 'אפס ירוק (Green Zero)'
                        : winInfo.color === 'red'
                        ? 'אדום (Red)'
                        : 'שחור (Black)'}
                    </span>
                  </div>
                </div>
              ) : (
                <span className="text-sm font-serif font-bold text-slate-300">
                  גלגל רולטה אירופאי מוגדל
                </span>
              )}
            </div>

            {/* The High-Resolution Enlarged Animated Wheel */}
            <RouletteWheel
              isSpinning={isSpinning}
              winningNumber={winningNumber}
              onSpinEnd={handleSpinEnd}
              quickMode={quickMode}
              isCenterModal={true}
              onCloseCenterModal={() => setShowCenterWheel(false)}
              stopRequested={stopRequested}
              zoomScale={wheelZoom}
            />

            {/* Spinning Controls: Manual Stop & 130% Zoom Enlarge */}
            {isSpinning && (
              <div className="mt-3 flex items-center justify-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <button
                  onClick={handleManualStop}
                  data-testid="modal-stop-button"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-serif font-black text-xs uppercase tracking-wider shadow-lg shadow-red-600/50 hover:scale-105 active:scale-95 animate-pulse flex items-center gap-2 cursor-pointer"
                  title="עצור את סיבוב הגלגל מיידית"
                >
                  <span className="w-2.5 h-2.5 rounded-sm bg-white" />
                  <span>עצור גלגל (Stop)</span>
                </button>

                <button
                  onClick={() => setWheelZoom((prev) => (prev === 1.3 ? 1.0 : 1.3))}
                  data-testid="zoom-toggle-button"
                  className={`px-4 py-2 rounded-xl border text-xs font-bold tracking-wide flex items-center gap-1.5 transition-all shadow-md ${
                    wheelZoom === 1.3
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-900/90 text-amber-300 border-amber-500/50 hover:bg-slate-800'
                  }`}
                  title="הגדל את הגלגל ב-130% בזמן הסיבוב"
                >
                  <span>{wheelZoom === 1.3 ? '🔍 130% מוגדל ✓' : '🔍 100% רגיל'}</span>
                </button>
              </div>
            )}

            {/* Result Box and Return Button when Stopped */}
            {!isSpinning && lastSpinResult && (
              <div className="mt-4 p-3.5 bg-slate-900/90 border border-amber-500/40 rounded-2xl shadow-2xl flex flex-col items-center gap-2 text-center max-w-md w-full animate-in zoom-in-95 duration-200">
                {dealerAnnouncement && (
                  <div
                    className={`w-full px-4 py-3 rounded-xl border flex flex-col sm:flex-row items-center justify-center gap-3 ${
                      lastSpinResult.totalWon > 0
                        ? 'bg-emerald-950/80 border-emerald-500/60'
                        : 'bg-slate-900/90 border-slate-700'
                    }`}
                  >
                    {(() => {
                      const numInfo = lastSpinResult.info;
                      const flashClass =
                        numInfo.color === 'black'
                          ? 'animate-flash-black-on-yellow'
                          : numInfo.color === 'red'
                          ? 'animate-flash-red-on-white'
                          : 'animate-flash-green-zero';
                      const colorLabel =
                        numInfo.color === 'black'
                          ? 'שחור'
                          : numInfo.color === 'red'
                          ? 'אדום'
                          : 'ירוק';
                      return (
                        <div
                          className={`shrink-0 px-4 py-1.5 rounded-xl border-2 flex items-center gap-2 shadow-lg ${flashClass}`}
                        >
                          <span className="font-mono font-black text-2xl sm:text-3xl leading-none">
                            {lastSpinResult.number}
                          </span>
                          <span className="text-sm sm:text-base font-black leading-none">
                            {colorLabel}
                          </span>
                        </div>
                      );
                    })()}
                    <div className="flex flex-col items-center sm:items-start text-center sm:text-right">
                      <span className="text-amber-400 text-xs font-bold">🗣️ כרוז הקזינו:</span>
                      <span className="text-lg sm:text-xl font-black text-white leading-snug">
                        {dealerAnnouncement}
                      </span>
                    </div>
                  </div>
                )}

                <div className="text-base font-bold text-white">
                  {lastSpinResult.totalWon > 0 ? (
                    <span>
                      🎉 זכית ב-${lastSpinResult.totalWon.toLocaleString()}!
                      {lastSpinResult.netProfit > 0 && ` (רווח נקי: +$${lastSpinResult.netProfit.toLocaleString()})`}
                    </span>
                  ) : (
                    <span>
                      בסיבוב הזה הפסדת ${lastSpinResult.totalBet.toLocaleString()}.
                    </span>
                  )}
                </div>

                {lastSpinResult.laPartageRefund > 0 && (
                  <div className="text-xs text-amber-300 font-semibold">
                    ★ החזר חוק La Partage: +${lastSpinResult.laPartageRefund} הוחזרו לחשבונך!
                  </div>
                )}

                <div className="text-xs text-slate-400">
                  יתרה עדכנית: <strong className="text-emerald-400 font-mono">${balance.toLocaleString()}</strong>
                </div>

                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={() => setShowCenterWheel(false)}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-serif font-black text-xs uppercase tracking-wider transition-all transform hover:scale-105 active:scale-95 shadow-md"
                  >
                    חזור לשולחן ההימורים (Esc / Space)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        results={resultsList}
      />
      <BettingPlanModal
        isOpen={isBettingPlanOpen}
        onClose={() => setIsBettingPlanOpen(false)}
        currentPlan={bettingPlan}
        hotNumbers={statistics.hotNumbers}
        tableSelectedNumbers={Array.from(
          new Set(
            bets
              .filter((b) => b.type === 'straight' && b.numbers.length === 1)
              .map((b) => b.numbers[0])
          )
        )}
        balance={balance + totalBet}
        onApplyPlan={handleApplyBettingPlan}
        onDisablePlan={handleDisableBettingPlan}
      />
    </div>
  );
}
