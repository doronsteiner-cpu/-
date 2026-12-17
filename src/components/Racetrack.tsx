import React, { useState } from 'react';
import {
  EUROPEAN_WHEEL_NUMBERS,
  NUMBERS_INFO,
  RED_NUMBERS,
  createVoisinsDuZeroBets,
  createTiersBets,
  createOrphelinsBets,
  createJeuZeroBets,
  createNeighborBets,
} from '../game/rouletteRules';
import { BetItem } from '../types/roulette';

interface RacetrackProps {
  selectedChip: number;
  onPlaceMultipleBets: (bets: BetItem[]) => void;
  disabled?: boolean;
}

export const Racetrack: React.FC<RacetrackProps> = ({
  selectedChip,
  onPlaceMultipleBets,
  disabled = false,
}) => {
  const [neighborDistance, setNeighborDistance] = useState<number>(2);
  const [hoveredNumbers, setHoveredNumbers] = useState<number[]>([]);

  // French bet sector definitions
  const handleVoisinsClick = () => {
    if (disabled) return;
    const bets = createVoisinsDuZeroBets(selectedChip);
    onPlaceMultipleBets(bets);
  };

  const handleTiersClick = () => {
    if (disabled) return;
    const bets = createTiersBets(selectedChip);
    onPlaceMultipleBets(bets);
  };

  const handleOrphelinsClick = () => {
    if (disabled) return;
    const bets = createOrphelinsBets(selectedChip);
    onPlaceMultipleBets(bets);
  };

  const handleJeuZeroClick = () => {
    if (disabled) return;
    const bets = createJeuZeroBets(selectedChip);
    onPlaceMultipleBets(bets);
  };

  const handleNeighborNumberClick = (num: number) => {
    if (disabled) return;
    const bets = createNeighborBets(num, neighborDistance, selectedChip);
    onPlaceMultipleBets(bets);
  };

  // Preview numbers when hovering call bet buttons
  const voisinsPreview = [22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25];
  const tiersPreview = [27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33];
  const orphelinsPreview = [1, 20, 14, 31, 9, 17, 34, 6];
  const jeuZeroPreview = [12, 35, 3, 26, 0, 32, 15];

  return (
    <div className="bg-slate-900/90 border border-amber-900/40 rounded-xl p-3 shadow-lg select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-serif font-bold text-amber-400 uppercase tracking-wider">
            Racetrack · הימורים צרפתיים (French Bets)
          </span>
          <span className="text-[10px] text-slate-400">
            סדר גלגל אמיתי
          </span>
        </div>

        {/* Neighbors Selector */}
        <div className="flex items-center gap-1.5 text-xs text-slate-300">
          <span>שכנים (Neighbors):</span>
          <div className="flex items-center bg-slate-800 rounded border border-slate-700 p-0.5">
            {[1, 2, 3, 4].map((dist) => (
              <button
                key={dist}
                onClick={() => setNeighborDistance(dist)}
                className={`px-2 py-0.5 text-xs font-mono font-bold rounded transition-colors ${
                  neighborDistance === dist
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={`בחר ${dist} שכנים מכל צד (${dist * 2 + 1} ז'יטונים)`}
              >
                ±{dist}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick French Bet Sector Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2.5">
        <button
          onClick={handleVoisinsClick}
          onMouseEnter={() => setHoveredNumbers(voisinsPreview)}
          onMouseLeave={() => setHoveredNumbers([])}
          disabled={disabled}
          className="flex flex-col items-center justify-center py-1.5 px-2 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-amber-950/60 hover:to-slate-900 border border-amber-500/30 hover:border-amber-400 rounded transition-all text-center group disabled:opacity-50"
        >
          <span className="text-xs font-bold text-amber-300 group-hover:text-amber-200">
            Voisins du Zéro
          </span>
          <span className="text-[10px] text-slate-400">9 ז'יטונים · 17 מספרים</span>
        </button>

        <button
          onClick={handleTiersClick}
          onMouseEnter={() => setHoveredNumbers(tiersPreview)}
          onMouseLeave={() => setHoveredNumbers([])}
          disabled={disabled}
          className="flex flex-col items-center justify-center py-1.5 px-2 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-amber-950/60 hover:to-slate-900 border border-amber-500/30 hover:border-amber-400 rounded transition-all text-center group disabled:opacity-50"
        >
          <span className="text-xs font-bold text-amber-300 group-hover:text-amber-200">
            Tiers du Cylindre
          </span>
          <span className="text-[10px] text-slate-400">6 ז'יטונים · 12 מספרים</span>
        </button>

        <button
          onClick={handleOrphelinsClick}
          onMouseEnter={() => setHoveredNumbers(orphelinsPreview)}
          onMouseLeave={() => setHoveredNumbers([])}
          disabled={disabled}
          className="flex flex-col items-center justify-center py-1.5 px-2 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-amber-950/60 hover:to-slate-900 border border-amber-500/30 hover:border-amber-400 rounded transition-all text-center group disabled:opacity-50"
        >
          <span className="text-xs font-bold text-amber-300 group-hover:text-amber-200">
            Orphelins
          </span>
          <span className="text-[10px] text-slate-400">5 ז'יטונים · 8 מספרים</span>
        </button>

        <button
          onClick={handleJeuZeroClick}
          onMouseEnter={() => setHoveredNumbers(jeuZeroPreview)}
          onMouseLeave={() => setHoveredNumbers([])}
          disabled={disabled}
          className="flex flex-col items-center justify-center py-1.5 px-2 bg-gradient-to-b from-slate-800 to-slate-900 hover:from-amber-950/60 hover:to-slate-900 border border-amber-500/30 hover:border-amber-400 rounded transition-all text-center group disabled:opacity-50"
        >
          <span className="text-xs font-bold text-amber-300 group-hover:text-amber-200">
            Jeu Zéro (משחק ה-0)
          </span>
          <span className="text-[10px] text-slate-400">4 ז'יטונים · 7 מספרים</span>
        </button>
      </div>

      {/* Racetrack Strip of Wheel Numbers */}
      <div className="overflow-x-auto pb-1" dir="ltr">
        <div className="flex items-center min-w-[700px] h-10 bg-slate-950 border border-slate-700 rounded-lg p-1 gap-0.5">
          {EUROPEAN_WHEEL_NUMBERS.map((num) => {
            const isRed = RED_NUMBERS.has(num);
            const isZero = num === 0;
            const isHovered = hoveredNumbers.includes(num);

            return (
              <button
                key={`race-${num}`}
                onClick={() => handleNeighborNumberClick(num)}
                disabled={disabled}
                onMouseEnter={() => {
                  const bets = createNeighborBets(num, neighborDistance, selectedChip);
                  setHoveredNumbers(bets.map((b) => b.numbers[0]));
                }}
                onMouseLeave={() => setHoveredNumbers([])}
                className={`flex-1 h-full flex items-center justify-center rounded font-mono font-bold text-xs transition-all ${
                  isZero
                    ? 'bg-emerald-700 text-white hover:bg-emerald-600'
                    : isRed
                    ? 'bg-red-700 text-white hover:bg-red-600'
                    : 'bg-zinc-800 text-white hover:bg-zinc-700'
                } ${
                  isHovered
                    ? 'ring-2 ring-yellow-400 scale-105 z-10 brightness-125'
                    : 'opacity-90'
                }`}
                title={`הימור שכן סביב ${num} (מרחק ±${neighborDistance})`}
              >
                {num}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
