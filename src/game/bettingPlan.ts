import {
  BetItem,
  BettingPlanConfig,
  BettingPlanRuntime,
} from '../types/roulette';

export const DEFAULT_BETTING_PLAN: BettingPlanConfig = {
  enabled: true,
  selectedNumbers: [17, 20, 32],
  initialStake: 5,
  lossTriggerRounds: 2,
  betMultiplier: 2,
  numberChangeMode: 'none',
  numbersToChange: [],
  numberChangeCount: 1,
  resetToBaseOnWin: true,
  resetNumbersOnWin: true,
  winTriggerRounds: 1,
  reduceBaseOnWinPercent: 0,
};

export function createInitialPlanRuntime(
  config: BettingPlanConfig
): BettingPlanRuntime {
  const uniqueNumbers = Array.from(
    new Set(config.selectedNumbers.filter((n) => n >= 0 && n <= 36))
  );
  const safeBase = Math.max(1, Math.round(config.initialStake));
  return {
    activeNumbers: uniqueNumbers.length > 0 ? uniqueNumbers : [17],
    currentBaseStake: safeBase,
    currentStake: safeBase,
    totalSpinsInPlan: 0,
    lossesSinceChange: 0,
    winsSinceChange: 0,
    lastActionNote: 'התוכנית הופעלה עם ההימור ההתחלתי',
  };
}

export function buildPlanBets(
  numbers: number[],
  stakePerNumber: number,
  seedPrefix: string = 'plan'
): BetItem[] {
  const safeStake = Math.max(1, Math.round(stakePerNumber));
  const uniqueNumbers = Array.from(
    new Set(numbers.filter((n) => n >= 0 && n <= 36))
  );
  return uniqueNumbers.map((num) => ({
    id: `${seedPrefix}-${num}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'straight',
    label: `Straight ${num}`,
    numbers: [num],
    amount: safeStake,
    positionKey: `num-${num}`,
  }));
}

export function advanceBettingPlan(
  config: BettingPlanConfig,
  runtime: BettingPlanRuntime,
  didWin: boolean
): BettingPlanRuntime {
  const nextSpins = runtime.totalSpinsInPlan + 1;
  let nextNumbers = [...runtime.activeNumbers];
  let nextBase = runtime.currentBaseStake;
  let nextStake = runtime.currentStake;
  let lossesSinceChange = runtime.lossesSinceChange;
  let winsSinceChange = runtime.winsSinceChange;
  const notes: string[] = [];

  if (didWin) {
    winsSinceChange += 1;
    lossesSinceChange = 0;
    const winThreshold = Math.max(1, Math.round(config.winTriggerRounds || 1));

    if (winsSinceChange >= winThreshold) {
      winsSinceChange = 0;

      // 3c. Reduce base stake by percentage if configured
      if (config.reduceBaseOnWinPercent > 0) {
        const clampedPct = Math.min(95, Math.max(0, config.reduceBaseOnWinPercent));
        nextBase = Math.max(1, Math.round(nextBase * (1 - clampedPct / 100)));
        notes.push(`הבסיס הוקטן ב-${clampedPct}% ל-$${nextBase}`);
      }

      // 3a. Reset stake (and optionally numbers) back to base
      if (config.resetToBaseOnWin) {
        nextStake = nextBase;
        notes.push(`ההימור ירד לבסיס ($${nextBase})`);
        if (config.resetNumbersOnWin) {
          const baseNums = Array.from(
            new Set(config.selectedNumbers.filter((n) => n >= 0 && n <= 36))
          );
          if (baseNums.length > 0) {
            nextNumbers = baseNums;
          }
        }
      } else if (config.reduceBaseOnWinPercent > 0) {
        const clampedPct = Math.min(95, Math.max(0, config.reduceBaseOnWinPercent));
        nextStake = Math.max(1, Math.round(nextStake * (1 - clampedPct / 100)));
      }
    } else {
      notes.push(`זכייה (${winsSinceChange}/${winThreshold} עד לשינוי)`);
    }
  } else {
    lossesSinceChange += 1;
    winsSinceChange = 0;
    const lossThreshold = Math.max(1, Math.round(config.lossTriggerRounds || 1));

    if (lossesSinceChange >= lossThreshold) {
      lossesSinceChange = 0;

      // 2a. Multiply bet amount
      const mult = config.betMultiplier > 0 ? config.betMultiplier : 1;
      if (mult !== 1) {
        nextStake = Math.max(1, Math.round(nextStake * mult));
        notes.push(`הימור הוכפל פי ${mult} ל-$${nextStake}`);
      }

      // 2b. Add or remove selected numbers
      const count = Math.max(1, Math.round(config.numberChangeCount || 1));
      if (config.numberChangeMode === 'add') {
        const added: number[] = [];
        // Prefer user's specified numbersToChange first
        for (const candidate of config.numbersToChange) {
          if (added.length >= count) break;
          if (candidate >= 0 && candidate <= 36 && !nextNumbers.includes(candidate)) {
            nextNumbers.push(candidate);
            added.push(candidate);
          }
        }
        // If no specific pool left, pick from remaining numbers 0..36
        if (added.length < count && config.numbersToChange.length === 0) {
          const remaining = Array.from({ length: 37 }, (_, i) => i).filter(
            (n) => !nextNumbers.includes(n)
          );
          while (added.length < count && remaining.length > 0) {
            const idx = Math.floor(Math.random() * remaining.length);
            const [picked] = remaining.splice(idx, 1);
            nextNumbers.push(picked);
            added.push(picked);
          }
        }
        if (added.length > 0) {
          notes.push(`נוספו מספרים: ${added.join(', ')}`);
        }
      } else if (config.numberChangeMode === 'remove' && nextNumbers.length > 1) {
        const removed: number[] = [];
        if (config.numbersToChange.length > 0) {
          for (const candidate of config.numbersToChange) {
            if (removed.length >= count || nextNumbers.length <= 1) break;
            const idx = nextNumbers.indexOf(candidate);
            if (idx !== -1) {
              nextNumbers.splice(idx, 1);
              removed.push(candidate);
            }
          }
        } else {
          while (removed.length < count && nextNumbers.length > 1) {
            const popped = nextNumbers.pop();
            if (popped !== undefined) removed.push(popped);
          }
        }
        if (removed.length > 0) {
          notes.push(`הוסרו מספרים: ${removed.join(', ')}`);
        }
      }
    } else {
      notes.push(`ללא זכייה (${lossesSinceChange}/${lossThreshold} עד לשינוי)`);
    }
  }

  return {
    activeNumbers: nextNumbers,
    currentBaseStake: nextBase,
    currentStake: nextStake,
    totalSpinsInPlan: nextSpins,
    lossesSinceChange,
    winsSinceChange,
    lastActionNote:
      notes.length > 0
        ? notes.join(' · ')
        : didWin
        ? 'זכייה — ממשיך לפי התוכנית'
        : 'ממשיך לפי התוכנית',
  };
}
