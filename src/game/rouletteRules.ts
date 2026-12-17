import {
  BetItem,
  BetType,
  FrenchCallBetType,
  RouletteColor,
  RouletteNumberInfo,
  SpinResult,
  TableStatistics,
} from '../types/roulette';

// European wheel sequence clockwise starting from 0
export const EUROPEAN_WHEEL_NUMBERS: number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

// Red numbers in European roulette
export const RED_NUMBERS: Set<number> = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

// Chip values available at the casino terminal
export const CHIP_VALUES: number[] = [1, 5, 25, 100, 500, 1000];

// Payout multipliers (ratio to 1, where 35 means player wins 35x stake + gets stake back)
export const PAYOUT_RATIOS: Record<BetType, number> = {
  straight: 35,
  split: 17,
  street: 11,
  trio: 11,
  corner: 8,
  basket: 8,
  sixline: 5,
  dozen1: 2,
  dozen2: 2,
  dozen3: 2,
  col1: 2,
  col2: 2,
  col3: 2,
  red: 1,
  black: 1,
  even: 1,
  odd: 1,
  low: 1,
  high: 1,
};

export function getNumberInfo(n: number): RouletteNumberInfo {
  let color: RouletteColor = 'green';
  if (n !== 0) {
    color = RED_NUMBERS.has(n) ? 'red' : 'black';
  }

  const isEven = n !== 0 && n % 2 === 0;
  const isOdd = n !== 0 && n % 2 !== 0;
  const isLow = n >= 1 && n <= 18;
  const isHigh = n >= 19 && n <= 36;

  let dozen: 1 | 2 | 3 | null = null;
  if (n >= 1 && n <= 12) dozen = 1;
  else if (n >= 13 && n <= 24) dozen = 2;
  else if (n >= 25 && n <= 36) dozen = 3;

  let column: 1 | 2 | 3 | null = null;
  if (n > 0) {
    const rem = n % 3;
    if (rem === 1) column = 1; // 1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34
    else if (rem === 2) column = 2; // 2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35
    else if (rem === 0) column = 3; // 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36
  }

  const wheelIndex = EUROPEAN_WHEEL_NUMBERS.indexOf(n);

  return {
    number: n,
    color,
    isEven,
    isOdd,
    isLow,
    isHigh,
    dozen,
    column,
    wheelIndex,
  };
}

// Pre-computed info map for numbers 0-36
export const NUMBERS_INFO: Record<number, RouletteNumberInfo> = Object.fromEntries(
  Array.from({ length: 37 }, (_, i) => [i, getNumberInfo(i)])
);

export function isEvenMoneyBet(type: BetType): boolean {
  return (
    type === 'red' ||
    type === 'black' ||
    type === 'even' ||
    type === 'odd' ||
    type === 'low' ||
    type === 'high'
  );
}

/**
 * Evaluates a single bet against the winning number.
 * Returns { won, payout, returnedStake, refund }
 */
export function evaluateBet(
  bet: BetItem,
  winningNumber: number,
  laPartage: boolean
): {
  won: boolean;
  payout: number;
  returnedStake: number;
  refund: number;
  netProfit: number;
} {
  const won = bet.numbers.includes(winningNumber);

  if (won) {
    const ratio = PAYOUT_RATIOS[bet.type] ?? 1;
    const payout = bet.amount * ratio;
    const returnedStake = bet.amount;
    return {
      won: true,
      payout,
      returnedStake,
      refund: 0,
      netProfit: payout,
    };
  }

  // European "La Partage" rule:
  // If winning number is 0, even-money bets recover 50% of the bet amount.
  if (winningNumber === 0 && laPartage && isEvenMoneyBet(bet.type)) {
    const refund = Math.floor(bet.amount / 2);
    return {
      won: false,
      payout: 0,
      returnedStake: 0,
      refund,
      netProfit: refund - bet.amount, // lost half
    };
  }

  return {
    won: false,
    payout: 0,
    returnedStake: 0,
    refund: 0,
    netProfit: -bet.amount,
  };
}

/**
 * Evaluates all bets for a spin
 */
export function evaluateSpin(
  bets: BetItem[],
  winningNumber: number,
  laPartage: boolean
): SpinResult {
  const info = NUMBERS_INFO[winningNumber];
  let totalBet = 0;
  let totalWon = 0;
  let laPartageRefund = 0;
  const winningBets: BetItem[] = [];

  for (const bet of bets) {
    totalBet += bet.amount;
    const res = evaluateBet(bet, winningNumber, laPartage);
    if (res.won) {
      winningBets.push(bet);
      totalWon += res.payout + res.returnedStake;
    } else if (res.refund > 0) {
      laPartageRefund += res.refund;
      totalWon += res.refund;
    }
  }

  const netProfit = totalWon - totalBet;

  return {
    number: winningNumber,
    info,
    timestamp: Date.now(),
    totalBet,
    totalWon,
    netProfit,
    winningBets,
    laPartageRefund,
  };
}

/**
 * French Call Bets definitions (Racetrack):
 * Standard chip units according to authentic Monte Carlo / European casino rules.
 */
export function createVoisinsDuZeroBets(chipValue: number): BetItem[] {
  // 9 chips covering 17 numbers: 22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25
  // - 2 chips on 0-2-3 trio
  // - 1 chip on 4-7 split
  // - 1 chip on 12-15 split
  // - 1 chip on 18-21 split
  // - 1 chip on 19-22 split
  // - 2 chips on 25-26-28-29 corner
  // - 1 chip on 32-35 split
  return [
    {
      id: `voisins-trio-0-2-3-${Date.now()}-1`,
      type: 'trio',
      label: 'Trio 0, 2, 3',
      numbers: [0, 2, 3],
      amount: chipValue * 2,
      positionKey: 'trio-0-2-3',
    },
    {
      id: `voisins-split-4-7-${Date.now()}-2`,
      type: 'split',
      label: 'Split 4-7',
      numbers: [4, 7],
      amount: chipValue,
      positionKey: 'split-4-7',
    },
    {
      id: `voisins-split-12-15-${Date.now()}-3`,
      type: 'split',
      label: 'Split 12-15',
      numbers: [12, 15],
      amount: chipValue,
      positionKey: 'split-12-15',
    },
    {
      id: `voisins-split-18-21-${Date.now()}-4`,
      type: 'split',
      label: 'Split 18-21',
      numbers: [18, 21],
      amount: chipValue,
      positionKey: 'split-18-21',
    },
    {
      id: `voisins-split-19-22-${Date.now()}-5`,
      type: 'split',
      label: 'Split 19-22',
      numbers: [19, 22],
      amount: chipValue,
      positionKey: 'split-19-22',
    },
    {
      id: `voisins-corner-25-29-${Date.now()}-6`,
      type: 'corner',
      label: 'Corner 25-26-28-29',
      numbers: [25, 26, 28, 29],
      amount: chipValue * 2,
      positionKey: 'corner-25-26-28-29',
    },
    {
      id: `voisins-split-32-35-${Date.now()}-7`,
      type: 'split',
      label: 'Split 32-35',
      numbers: [32, 35],
      amount: chipValue,
      positionKey: 'split-32-35',
    },
  ];
}

export function createTiersBets(chipValue: number): BetItem[] {
  // 6 chips covering 12 numbers: 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33
  // 1 chip each on splits: 5-8, 10-11, 13-16, 23-24, 27-30, 33-36
  return [
    {
      id: `tiers-split-5-8-${Date.now()}-1`,
      type: 'split',
      label: 'Split 5-8',
      numbers: [5, 8],
      amount: chipValue,
      positionKey: 'split-5-8',
    },
    {
      id: `tiers-split-10-11-${Date.now()}-2`,
      type: 'split',
      label: 'Split 10-11',
      numbers: [10, 11],
      amount: chipValue,
      positionKey: 'split-10-11',
    },
    {
      id: `tiers-split-13-16-${Date.now()}-3`,
      type: 'split',
      label: 'Split 13-16',
      numbers: [13, 16],
      amount: chipValue,
      positionKey: 'split-13-16',
    },
    {
      id: `tiers-split-23-24-${Date.now()}-4`,
      type: 'split',
      label: 'Split 23-24',
      numbers: [23, 24],
      amount: chipValue,
      positionKey: 'split-23-24',
    },
    {
      id: `tiers-split-27-30-${Date.now()}-5`,
      type: 'split',
      label: 'Split 27-30',
      numbers: [27, 30],
      amount: chipValue,
      positionKey: 'split-27-30',
    },
    {
      id: `tiers-split-33-36-${Date.now()}-6`,
      type: 'split',
      label: 'Split 33-36',
      numbers: [33, 36],
      amount: chipValue,
      positionKey: 'split-33-36',
    },
  ];
}

export function createOrphelinsBets(chipValue: number): BetItem[] {
  // 5 chips covering 8 numbers: 1, 20, 14, 31, 9 and 17, 34, 6
  // - 1 chip straight on 1
  // - 1 chip on split 6-9
  // - 1 chip on split 14-17
  // - 1 chip on split 17-20
  // - 1 chip on split 31-34
  return [
    {
      id: `orphelins-straight-1-${Date.now()}-1`,
      type: 'straight',
      label: 'Straight 1',
      numbers: [1],
      amount: chipValue,
      positionKey: 'num-1',
    },
    {
      id: `orphelins-split-6-9-${Date.now()}-2`,
      type: 'split',
      label: 'Split 6-9',
      numbers: [6, 9],
      amount: chipValue,
      positionKey: 'split-6-9',
    },
    {
      id: `orphelins-split-14-17-${Date.now()}-3`,
      type: 'split',
      label: 'Split 14-17',
      numbers: [14, 17],
      amount: chipValue,
      positionKey: 'split-14-17',
    },
    {
      id: `orphelins-split-17-20-${Date.now()}-4`,
      type: 'split',
      label: 'Split 17-20',
      numbers: [17, 20],
      amount: chipValue,
      positionKey: 'split-17-20',
    },
    {
      id: `orphelins-split-31-34-${Date.now()}-5`,
      type: 'split',
      label: 'Split 31-34',
      numbers: [31, 34],
      amount: chipValue,
      positionKey: 'split-31-34',
    },
  ];
}

export function createJeuZeroBets(chipValue: number): BetItem[] {
  // 4 chips covering 7 numbers around 0: 12, 35, 3, 26, 0, 32, 15
  // - 1 chip straight on 26
  // - 1 chip on split 0-3
  // - 1 chip on split 12-15
  // - 1 chip on split 32-35
  return [
    {
      id: `jeu-zero-straight-26-${Date.now()}-1`,
      type: 'straight',
      label: 'Straight 26',
      numbers: [26],
      amount: chipValue,
      positionKey: 'num-26',
    },
    {
      id: `jeu-zero-split-0-3-${Date.now()}-2`,
      type: 'split',
      label: 'Split 0-3',
      numbers: [0, 3],
      amount: chipValue,
      positionKey: 'split-0-3',
    },
    {
      id: `jeu-zero-split-12-15-${Date.now()}-3`,
      type: 'split',
      label: 'Split 12-15',
      numbers: [12, 15],
      amount: chipValue,
      positionKey: 'split-12-15',
    },
    {
      id: `jeu-zero-split-32-35-${Date.now()}-4`,
      type: 'split',
      label: 'Split 32-35',
      numbers: [32, 35],
      amount: chipValue,
      positionKey: 'split-32-35',
    },
  ];
}

export function createNeighborBets(
  targetNumber: number,
  neighborDistance: number = 2,
  chipValue: number
): BetItem[] {
  const centerIdx = EUROPEAN_WHEEL_NUMBERS.indexOf(targetNumber);
  if (centerIdx === -1) return [];

  const len = EUROPEAN_WHEEL_NUMBERS.length;
  const pickedNumbers: number[] = [];

  for (let offset = -neighborDistance; offset <= neighborDistance; offset++) {
    const idx = (centerIdx + offset + len) % len;
    pickedNumbers.push(EUROPEAN_WHEEL_NUMBERS[idx]);
  }

  // Each neighbor bet is placed as a straight bet on each number
  return pickedNumbers.map((num, i) => ({
    id: `neighbor-${num}-${Date.now()}-${i}`,
    type: 'straight',
    label: `Straight ${num}`,
    numbers: [num],
    amount: chipValue,
    positionKey: `num-${num}`,
  }));
}

export function computeStatistics(history: number[]): TableStatistics {
  const totalSpins = history.length;
  const frequencyMap: Record<number, number> = {};

  for (let i = 0; i <= 36; i++) {
    frequencyMap[i] = 0;
  }

  let redCount = 0;
  let blackCount = 0;
  let greenCount = 0;
  let evenCount = 0;
  let oddCount = 0;
  let lowCount = 0;
  let highCount = 0;
  const dozenCounts: [number, number, number] = [0, 0, 0];
  const columnCounts: [number, number, number] = [0, 0, 0];

  for (const n of history) {
    frequencyMap[n] = (frequencyMap[n] || 0) + 1;
    const info = NUMBERS_INFO[n];
    if (info) {
      if (info.color === 'red') redCount++;
      else if (info.color === 'black') blackCount++;
      else greenCount++;

      if (info.isEven) evenCount++;
      if (info.isOdd) oddCount++;
      if (info.isLow) lowCount++;
      if (info.isHigh) highCount++;

      if (info.dozen === 1) dozenCounts[0]++;
      else if (info.dozen === 2) dozenCounts[1]++;
      else if (info.dozen === 3) dozenCounts[2]++;

      if (info.column === 1) columnCounts[0]++;
      else if (info.column === 2) columnCounts[1]++;
      else if (info.column === 3) columnCounts[2]++;
    }
  }

  // Determine hot and cold numbers
  const sorted = Object.entries(frequencyMap).sort(
    ([, a], [, b]) => b - a
  );

  const hotNumbers = sorted.slice(0, 4).map(([num]) => Number(num));
  const coldNumbers = sorted.slice(-4).reverse().map(([num]) => Number(num));

  return {
    totalSpins,
    redCount,
    blackCount,
    greenCount,
    evenCount,
    oddCount,
    lowCount,
    highCount,
    dozenCounts,
    columnCounts,
    frequencyMap,
    hotNumbers,
    coldNumbers,
  };
}

// Generate realistic initial history for the electronic board
export function generateSeedHistory(count: number = 18): number[] {
  const sample: number[] = [
    26, 17, 32, 0, 11, 23, 7, 36, 19, 4, 21, 2, 25, 34, 15, 8, 30, 14,
  ];
  return sample.slice(0, count);
}
