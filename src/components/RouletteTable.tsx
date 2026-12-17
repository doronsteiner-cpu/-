import React, { useState } from 'react';
import { BetItem, BetType, RouletteColor } from '../types/roulette';
import { NUMBERS_INFO, RED_NUMBERS } from '../game/rouletteRules';

interface RouletteTableProps {
  bets: BetItem[];
  selectedChip: number;
  onPlaceBet: (bet: Omit<BetItem, 'id'>) => void;
  onRemoveBetAtPosition?: (positionKey: string) => void;
  winningNumber: number | null;
  disabled?: boolean;
}

export const RouletteTable: React.FC<RouletteTableProps> = ({
  bets,
  selectedChip,
  onPlaceBet,
  onRemoveBetAtPosition,
  winningNumber,
  disabled = false,
}) => {
  // Hovered bet for highlighting numbers covered
  const [hoveredNumbers, setHoveredNumbers] = useState<number[]>([]);

  // Create a map of positionKey -> total amount and bet info
  const betsByPosition: Record<string, { amount: number; bet: BetItem }> = {};
  for (const bet of bets) {
    if (!betsByPosition[bet.positionKey]) {
      betsByPosition[bet.positionKey] = { amount: 0, bet };
    }
    betsByPosition[bet.positionKey].amount += bet.amount;
  }

  const handleBetClick = (
    type: BetType,
    label: string,
    numbers: number[],
    positionKey: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (disabled) return;
    onPlaceBet({
      type,
      label,
      numbers,
      amount: selectedChip,
      positionKey,
    });
  };

  const handleContextMenu = (positionKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled || !onRemoveBetAtPosition) return;
    onRemoveBetAtPosition(positionKey);
  };

  // Helper to get chip visual style based on amount
  const getChipStyle = (amount: number) => {
    if (amount >= 1000) return 'bg-amber-500 border-amber-200 text-black shadow-amber-500/50';
    if (amount >= 500) return 'bg-purple-700 border-purple-300 text-white shadow-purple-500/50';
    if (amount >= 100) return 'bg-zinc-900 border-zinc-300 text-white shadow-zinc-500/50';
    if (amount >= 25) return 'bg-emerald-600 border-emerald-300 text-white shadow-emerald-500/50';
    if (amount >= 5) return 'bg-red-600 border-red-300 text-white shadow-red-500/50';
    return 'bg-blue-600 border-blue-200 text-white shadow-blue-500/50';
  };

  // Render chip stack badge on a position
  const renderChipStack = (positionKey: string) => {
    const data = betsByPosition[positionKey];
    if (!data) return null;
    const isWinner = winningNumber !== null && data.bet.numbers.includes(winningNumber);

    return (
      <div
        className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
        title={`${data.bet.label}: $${data.amount}`}
      >
        <div
          className={`relative flex items-center justify-center w-6 h-6 rounded-full border-2 border-dashed shadow-md transition-all transform scale-100 animate-in zoom-in-50 duration-150 ${getChipStyle(
            data.amount
          )} ${isWinner ? 'ring-2 ring-yellow-300 ring-offset-1 scale-110 animate-bounce' : ''}`}
        >
          <span className="text-[9px] font-black font-mono leading-none">
            {data.amount >= 1000 ? `${data.amount / 1000}k` : data.amount}
          </span>
        </div>
      </div>
    );
  };

  // Grid definition: 12 columns, 3 rows
  // Row 3 (top): 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36
  // Row 2 (middle): 2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35
  // Row 1 (bottom): 1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34
  const rows = [
    [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
    [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
    [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
  ];

  return (
    <div
      dir="ltr"
      className="relative select-none overflow-x-auto p-3 bg-[#0c3924] rounded-2xl border-4 border-[#1f563b] shadow-[inset_0_0_60px_rgba(0,0,0,0.6),0_10px_30px_rgba(0,0,0,0.8)]"
    >
      {/* Felt gold branding texture */}
      <div className="flex justify-between items-center px-4 pb-1 text-[#296848] text-[11px] font-serif font-black tracking-widest uppercase pointer-events-none opacity-40">
        <span>European Electronic Table · Single Zero</span>
        <span>Table Limits: $1 - $5,000</span>
      </div>

      <div className="min-w-[760px]">
        {/* Main Grid Area: 0 on left + 12x3 numbers + 2:1 column bets on right */}
        <div className="flex border-2 border-yellow-500/70 bg-[#092e1d] shadow-2xl rounded-sm">
          {/* Zero (0) Cell */}
          <div
            className={`relative flex items-center justify-center w-14 border-r-2 border-yellow-500/70 cursor-pointer transition-all ${
              hoveredNumbers.includes(0)
                ? 'bg-emerald-600/60 ring-2 ring-yellow-400 z-10'
                : 'bg-emerald-800 hover:bg-emerald-700'
            } ${winningNumber === 0 ? 'bg-yellow-500/40 ring-4 ring-yellow-300' : ''}`}
            onClick={(e) => handleBetClick('straight', 'Straight 0', [0], 'num-0', e)}
            onContextMenu={(e) => handleContextMenu('num-0', e)}
            onMouseEnter={() => setHoveredNumbers([0])}
            onMouseLeave={() => setHoveredNumbers([])}
            role="button"
            aria-label="הימור ישר על 0"
          >
            {renderChipStack('num-0')}
            {winningNumber === 0 && (
              <div className="absolute top-1 right-1 w-3 h-3 bg-yellow-400 rounded-full border border-black shadow" title="Dolly Marker" />
            )}
            <span className="text-2xl font-black font-mono text-white tracking-wider">0</span>

            {/* Split hotspot with Row 3 (0-3) */}
            <div
              className="absolute top-0 right-0 w-3 h-1/3 z-10 hover:bg-yellow-400/80 cursor-pointer"
              title="Split 0-3"
              onClick={(e) => handleBetClick('split', 'Split 0-3', [0, 3], 'split-0-3', e)}
              onMouseEnter={() => setHoveredNumbers([0, 3])}
              onMouseLeave={() => setHoveredNumbers([])}
            >
              {renderChipStack('split-0-3')}
            </div>
            {/* Split hotspot with Row 2 (0-2) */}
            <div
              className="absolute top-1/3 right-0 w-3 h-1/3 z-10 hover:bg-yellow-400/80 cursor-pointer"
              title="Split 0-2"
              onClick={(e) => handleBetClick('split', 'Split 0-2', [0, 2], 'split-0-2', e)}
              onMouseEnter={() => setHoveredNumbers([0, 2])}
              onMouseLeave={() => setHoveredNumbers([])}
            >
              {renderChipStack('split-0-2')}
            </div>
            {/* Split hotspot with Row 1 (0-1) */}
            <div
              className="absolute bottom-0 right-0 w-3 h-1/3 z-10 hover:bg-yellow-400/80 cursor-pointer"
              title="Split 0-1"
              onClick={(e) => handleBetClick('split', 'Split 0-1', [0, 1], 'split-0-1', e)}
              onMouseEnter={() => setHoveredNumbers([0, 1])}
              onMouseLeave={() => setHoveredNumbers([])}
            >
              {renderChipStack('split-0-1')}
            </div>
            {/* Trio 0-1-2 hotspot */}
            <div
              className="absolute bottom-1/3 right-0 w-4 h-4 -mr-2 -mb-2 z-20 rounded-full hover:bg-amber-400 cursor-pointer"
              title="Trio 0-1-2"
              onClick={(e) => handleBetClick('trio', 'Trio 0-1-2', [0, 1, 2], 'trio-0-1-2', e)}
              onMouseEnter={() => setHoveredNumbers([0, 1, 2])}
              onMouseLeave={() => setHoveredNumbers([])}
            >
              {renderChipStack('trio-0-1-2')}
            </div>
            {/* Trio 0-2-3 hotspot */}
            <div
              className="absolute top-1/3 right-0 w-4 h-4 -mr-2 -mt-2 z-20 rounded-full hover:bg-amber-400 cursor-pointer"
              title="Trio 0-2-3"
              onClick={(e) => handleBetClick('trio', 'Trio 0-2-3', [0, 2, 3], 'trio-0-2-3', e)}
              onMouseEnter={() => setHoveredNumbers([0, 2, 3])}
              onMouseLeave={() => setHoveredNumbers([])}
            >
              {renderChipStack('trio-0-2-3')}
            </div>
            {/* Basket / First Four 0-1-2-3 hotspot */}
            <div
              className="absolute bottom-0 right-0 w-5 h-5 -mr-2.5 -mb-2.5 z-20 rounded-full hover:bg-amber-300 cursor-pointer"
              title="First Four 0-1-2-3"
              onClick={(e) => handleBetClick('basket', 'Basket 0-1-2-3', [0, 1, 2, 3], 'basket-0-1-2-3', e)}
              onMouseEnter={() => setHoveredNumbers([0, 1, 2, 3])}
              onMouseLeave={() => setHoveredNumbers([])}
            >
              {renderChipStack('basket-0-1-2-3')}
            </div>
          </div>

          {/* Numbers Grid (3 rows x 12 cols) */}
          <div className="flex-1 grid grid-rows-3">
            {rows.map((rowNumbers, rowIdx) => (
              <div key={`row-${rowIdx}`} className="flex border-b border-yellow-500/50 last:border-b-0">
                {rowNumbers.map((num, colIdx) => {
                  const isRed = RED_NUMBERS.has(num);
                  const isWinning = winningNumber === num;
                  const isHovered = hoveredNumbers.includes(num);
                  const posKey = `num-${num}`;

                  return (
                    <div
                      key={`num-${num}`}
                      className={`relative flex-1 h-10 sm:h-11 flex items-center justify-center border-r border-yellow-500/50 cursor-pointer transition-all duration-100 ${
                        isRed
                          ? isHovered
                            ? 'bg-red-500 ring-2 ring-yellow-300 z-10'
                            : 'bg-red-700/90 hover:bg-red-600'
                          : isHovered
                          ? 'bg-zinc-700 ring-2 ring-yellow-300 z-10'
                          : 'bg-zinc-900/95 hover:bg-zinc-800'
                      } ${isWinning ? 'ring-4 ring-yellow-400 bg-yellow-500/40 z-10' : ''}`}
                      onClick={(e) => handleBetClick('straight', `Straight ${num}`, [num], posKey, e)}
                      onContextMenu={(e) => handleContextMenu(posKey, e)}
                      onMouseEnter={() => setHoveredNumbers([num])}
                      onMouseLeave={() => setHoveredNumbers([])}
                      role="button"
                      aria-label={`מספר ${num} ${isRed ? 'אדום' : 'שחור'}`}
                    >
                      {renderChipStack(posKey)}
                      {isWinning && (
                        <div
                          className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-yellow-400 rounded-full border-2 border-black shadow-lg z-30 animate-pulse"
                          title="Dolly Marker"
                        />
                      )}
                      <span className="text-base font-bold font-mono text-white tracking-wide">
                        {num}
                      </span>

                      {/* Hotspots for Splits, Corners, Streets */}
                      {/* Vertical split hotspot (between row and row below) */}
                      {rowIdx < 2 && (
                        <div
                          className="absolute bottom-0 left-0 right-0 h-3 -mb-1.5 z-10 hover:bg-yellow-400/80 cursor-pointer"
                          title={`Split ${num}-${rows[rowIdx + 1][colIdx]}`}
                          onClick={(e) => {
                            const other = rows[rowIdx + 1][colIdx];
                            const sKey = `split-${Math.min(num, other)}-${Math.max(num, other)}`;
                            handleBetClick('split', `Split ${num}-${other}`, [num, other], sKey, e);
                          }}
                          onMouseEnter={() => setHoveredNumbers([num, rows[rowIdx + 1][colIdx]])}
                          onMouseLeave={() => setHoveredNumbers([])}
                        >
                          {renderChipStack(
                            `split-${Math.min(num, rows[rowIdx + 1][colIdx])}-${Math.max(
                              num,
                              rows[rowIdx + 1][colIdx]
                            )}`
                          )}
                        </div>
                      )}

                      {/* Horizontal split hotspot (between this col and next col) */}
                      {colIdx < 11 && (
                        <div
                          className="absolute top-0 bottom-0 right-0 w-3 -mr-1.5 z-10 hover:bg-yellow-400/80 cursor-pointer"
                          title={`Split ${num}-${rowNumbers[colIdx + 1]}`}
                          onClick={(e) => {
                            const other = rowNumbers[colIdx + 1];
                            const sKey = `split-${Math.min(num, other)}-${Math.max(num, other)}`;
                            handleBetClick('split', `Split ${num}-${other}`, [num, other], sKey, e);
                          }}
                          onMouseEnter={() => setHoveredNumbers([num, rowNumbers[colIdx + 1]])}
                          onMouseLeave={() => setHoveredNumbers([])}
                        >
                          {renderChipStack(
                            `split-${Math.min(num, rowNumbers[colIdx + 1])}-${Math.max(
                              num,
                              rowNumbers[colIdx + 1]
                            )}`
                          )}
                        </div>
                      )}

                      {/* Corner hotspot (intersection of 4 numbers) */}
                      {rowIdx < 2 && colIdx < 11 && (
                        <div
                          className="absolute bottom-0 right-0 w-4 h-4 -mr-2 -mb-2 z-20 rounded-full hover:bg-yellow-400 cursor-pointer"
                          title={`Corner ${num}, ${rowNumbers[colIdx + 1]}, ${rows[rowIdx + 1][colIdx]}, ${rows[rowIdx + 1][colIdx + 1]}`}
                          onClick={(e) => {
                            const cornerNums = [
                              num,
                              rowNumbers[colIdx + 1],
                              rows[rowIdx + 1][colIdx],
                              rows[rowIdx + 1][colIdx + 1],
                            ].sort((a, b) => a - b);
                            const cKey = `corner-${cornerNums.join('-')}`;
                            handleBetClick(
                              'corner',
                              `Corner ${cornerNums.join(',')}`,
                              cornerNums,
                              cKey,
                              e
                            );
                          }}
                          onMouseEnter={() => {
                            const cornerNums = [
                              num,
                              rowNumbers[colIdx + 1],
                              rows[rowIdx + 1][colIdx],
                              rows[rowIdx + 1][colIdx + 1],
                            ];
                            setHoveredNumbers(cornerNums);
                          }}
                          onMouseLeave={() => setHoveredNumbers([])}
                        >
                          {renderChipStack(
                            `corner-${[
                              num,
                              rowNumbers[colIdx + 1],
                              rows[rowIdx + 1][colIdx],
                              rows[rowIdx + 1][colIdx + 1],
                            ]
                              .sort((a, b) => a - b)
                              .join('-')}`
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* 2 to 1 Column Bets (Right Side) */}
          <div className="w-16 flex flex-col">
            {[3, 2, 1].map((colNum, idx) => {
              const colNumbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(
                (c) => rows[idx][c]
              );
              const posKey = `col-${colNum}`;
              const isHovered = colNumbers.some((n) => hoveredNumbers.includes(n));

              return (
                <div
                  key={posKey}
                  className={`relative flex-1 flex items-center justify-center border-b border-yellow-500/50 last:border-b-0 cursor-pointer transition-colors ${
                    isHovered ? 'bg-yellow-600/50 text-white' : 'bg-[#082819] hover:bg-emerald-900 text-yellow-300'
                  }`}
                  onClick={(e) =>
                    handleBetClick(
                      `col${colNum}` as BetType,
                      `Column ${colNum} (2:1)`,
                      colNumbers,
                      posKey,
                      e
                    )
                  }
                  onContextMenu={(e) => handleContextMenu(posKey, e)}
                  onMouseEnter={() => setHoveredNumbers(colNumbers)}
                  onMouseLeave={() => setHoveredNumbers([])}
                  role="button"
                  aria-label={`הימור עמודה ${colNum}`}
                >
                  {renderChipStack(posKey)}
                  <span className="text-xs font-black font-mono tracking-wider">2 to 1</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Street Bets Hotspot Strip (Just below row 1) */}
        <div className="flex pl-14 pr-16 h-4 -mt-2">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((colIdx) => {
            const streetNums = [rows[2][colIdx], rows[1][colIdx], rows[0][colIdx]];
            const posKey = `street-${streetNums.join('-')}`;
            return (
              <div
                key={posKey}
                className="relative flex-1 flex items-center justify-center cursor-pointer z-20 group"
                onClick={(e) =>
                  handleBetClick('street', `Street ${streetNums.join(',')}`, streetNums, posKey, e)
                }
                onContextMenu={(e) => handleContextMenu(posKey, e)}
                onMouseEnter={() => setHoveredNumbers(streetNums)}
                onMouseLeave={() => setHoveredNumbers([])}
                title={`Street ${streetNums.join(', ')}`}
              >
                <div className="w-3 h-3 rounded-full bg-yellow-500/20 group-hover:bg-yellow-400 border border-yellow-500/50" />
                {renderChipStack(posKey)}

                {/* Six Line hotspot (between this street and next street) */}
                {colIdx < 11 && (
                  <div
                    className="absolute right-0 w-3 h-3 -mr-1.5 rounded-full bg-yellow-500/30 hover:bg-amber-300 border border-yellow-400 z-30"
                    title={`Six Line ${streetNums[0]}-${streetNums[0] + 5}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextStreet = [
                        rows[2][colIdx + 1],
                        rows[1][colIdx + 1],
                        rows[0][colIdx + 1],
                      ];
                      const sixNums = [...streetNums, ...nextStreet].sort((a, b) => a - b);
                      const sixKey = `sixline-${sixNums[0]}-${sixNums[5]}`;
                      handleBetClick(
                        'sixline',
                        `Six Line ${sixNums[0]}-${sixNums[5]}`,
                        sixNums,
                        sixKey,
                        e
                      );
                    }}
                    onMouseEnter={() => {
                      const nextStreet = [
                        rows[2][colIdx + 1],
                        rows[1][colIdx + 1],
                        rows[0][colIdx + 1],
                      ];
                      setHoveredNumbers([...streetNums, ...nextStreet]);
                    }}
                    onMouseLeave={() => setHoveredNumbers([])}
                  >
                    {renderChipStack(
                      `sixline-${streetNums[0]}-${rows[0][colIdx + 1]}`
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Dozen Bets: 1st 12, 2nd 12, 3rd 12 */}
        <div className="flex pl-14 pr-16 mt-2 border-2 border-yellow-500/70 bg-[#092e1d] rounded-sm">
          {[
            { label: '1st 12 (1-12)', type: 'dozen1' as BetType, start: 1, end: 12 },
            { label: '2nd 12 (13-24)', type: 'dozen2' as BetType, start: 13, end: 24 },
            { label: '3rd 12 (25-36)', type: 'dozen3' as BetType, start: 25, end: 36 },
          ].map((d, i) => {
            const nums = Array.from({ length: 12 }, (_, idx) => d.start + idx);
            const posKey = `dozen-${i + 1}`;
            const isHovered = nums.some((n) => hoveredNumbers.includes(n));

            return (
              <div
                key={posKey}
                className={`relative flex-1 h-8 flex items-center justify-center border-r border-yellow-500/50 last:border-r-0 cursor-pointer transition-colors ${
                  isHovered ? 'bg-yellow-600/40 text-white' : 'hover:bg-[#0e442b] text-yellow-200'
                }`}
                onClick={(e) => handleBetClick(d.type, d.label, nums, posKey, e)}
                onContextMenu={(e) => handleContextMenu(posKey, e)}
                onMouseEnter={() => setHoveredNumbers(nums)}
                onMouseLeave={() => setHoveredNumbers([])}
                role="button"
                aria-label={`הימור ${d.label}`}
              >
                {renderChipStack(posKey)}
                <span className="text-xs font-bold font-serif tracking-wider uppercase">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Outside Bets (Even Money): 1-18, EVEN, RED, BLACK, ODD, 19-36 */}
        <div className="flex pl-14 pr-16 mt-1 border-2 border-yellow-500/70 bg-[#092e1d] rounded-sm">
          {[
            {
              key: 'outside-low',
              label: '1 to 18 (Manque)',
              type: 'low' as BetType,
              nums: Array.from({ length: 18 }, (_, i) => i + 1),
              cls: 'text-yellow-200 hover:bg-[#0e442b]',
            },
            {
              key: 'outside-even',
              label: 'EVEN (Pair)',
              type: 'even' as BetType,
              nums: Array.from({ length: 18 }, (_, i) => (i + 1) * 2),
              cls: 'text-yellow-200 hover:bg-[#0e442b]',
            },
            {
              key: 'outside-red',
              label: 'RED (Rouge)',
              type: 'red' as BetType,
              nums: Array.from(RED_NUMBERS),
              cls: 'bg-red-700/80 hover:bg-red-600 text-white font-black',
            },
            {
              key: 'outside-black',
              label: 'BLACK (Noir)',
              type: 'black' as BetType,
              nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => !RED_NUMBERS.has(n)),
              cls: 'bg-zinc-900/95 hover:bg-zinc-800 text-white font-black',
            },
            {
              key: 'outside-odd',
              label: 'ODD (Impair)',
              type: 'odd' as BetType,
              nums: Array.from({ length: 18 }, (_, i) => i * 2 + 1),
              cls: 'text-yellow-200 hover:bg-[#0e442b]',
            },
            {
              key: 'outside-high',
              label: '19 to 36 (Passe)',
              type: 'high' as BetType,
              nums: Array.from({ length: 18 }, (_, i) => i + 19),
              cls: 'text-yellow-200 hover:bg-[#0e442b]',
            },
          ].map((out) => {
            const isHovered = out.nums.some((n) => hoveredNumbers.includes(n));
            return (
              <div
                key={out.key}
                className={`relative flex-1 h-8 flex items-center justify-center border-r border-yellow-500/50 last:border-r-0 cursor-pointer transition-colors ${
                  out.cls
                } ${isHovered ? 'ring-2 ring-yellow-400 ring-inset bg-yellow-600/40' : ''}`}
                onClick={(e) => handleBetClick(out.type, out.label, out.nums, out.key, e)}
                onContextMenu={(e) => handleContextMenu(out.key, e)}
                onMouseEnter={() => setHoveredNumbers(out.nums)}
                onMouseLeave={() => setHoveredNumbers([])}
                role="button"
                aria-label={`הימור ${out.label}`}
              >
                {renderChipStack(out.key)}
                <span className="text-xs font-bold font-serif tracking-wide uppercase">
                  {out.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
