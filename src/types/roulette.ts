export type RouletteColor = 'red' | 'black' | 'green';

export type InsideBetType =
  | 'straight'
  | 'split'
  | 'street'
  | 'corner'
  | 'sixline'
  | 'trio'
  | 'basket';

export type OutsideBetType =
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low' // 1-18
  | 'high' // 19-36
  | 'dozen1' // 1-12
  | 'dozen2' // 13-24
  | 'dozen3' // 25-36
  | 'col1'
  | 'col2'
  | 'col3';

export type FrenchCallBetType =
  | 'voisins'
  | 'tiers'
  | 'orphelins'
  | 'jeuZero'
  | 'neighbor';

export type BetType = InsideBetType | OutsideBetType;

export interface BetItem {
  id: string;
  type: BetType;
  label: string;
  numbers: number[];
  amount: number;
  chipDenominations?: Record<number, number>; // chip breakdown
  positionKey: string; // unique key for table spot
}

export interface RouletteNumberInfo {
  number: number;
  color: RouletteColor;
  isEven: boolean;
  isOdd: boolean;
  isLow: boolean; // 1-18
  isHigh: boolean; // 19-36
  dozen: 1 | 2 | 3 | null;
  column: 1 | 2 | 3 | null;
  wheelIndex: number;
}

export interface SpinResult {
  number: number;
  info: RouletteNumberInfo;
  timestamp: number;
  totalBet: number;
  totalWon: number;
  netProfit: number;
  winningBets: BetItem[];
  laPartageRefund: number;
}

export interface ChipConfig {
  value: number;
  colorName: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  accentColor: string;
  label: string;
}

export interface TableStatistics {
  totalSpins: number;
  redCount: number;
  blackCount: number;
  greenCount: number;
  evenCount: number;
  oddCount: number;
  lowCount: number;
  highCount: number;
  dozenCounts: [number, number, number];
  columnCounts: [number, number, number];
  frequencyMap: Record<number, number>;
  hotNumbers: number[];
  coldNumbers: number[];
}

export type PlanNumberChangeMode = 'none' | 'add' | 'remove';

export interface BettingPlanConfig {
  enabled: boolean;
  selectedNumbers: number[];
  initialStake: number;
  lossTriggerRounds: number;
  betMultiplier: number;
  numberChangeMode: PlanNumberChangeMode;
  numbersToChange: number[];
  numberChangeCount: number;
  resetToBaseOnWin: boolean;
  resetNumbersOnWin: boolean;
  winTriggerRounds: number;
  reduceBaseOnWinPercent: number;
}

export interface BettingPlanRuntime {
  activeNumbers: number[];
  currentBaseStake: number;
  currentStake: number;
  totalSpinsInPlan: number;
  lossesSinceChange: number;
  winsSinceChange: number;
  lastActionNote: string;
}

