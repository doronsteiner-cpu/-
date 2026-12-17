import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EUROPEAN_WHEEL_NUMBERS,
  RED_NUMBERS,
  NUMBERS_INFO,
  evaluateBet,
  evaluateSpin,
  createVoisinsDuZeroBets,
  createTiersBets,
  createOrphelinsBets,
  createJeuZeroBets,
  createNeighborBets,
  computeStatistics,
} from './rouletteRules';
import { BetItem } from '../types/roulette';

test('European wheel layout contains exactly 37 distinct numbers from 0 to 36', () => {
  assert.equal(EUROPEAN_WHEEL_NUMBERS.length, 37);
  const set = new Set(EUROPEAN_WHEEL_NUMBERS);
  assert.equal(set.size, 37);
  for (let i = 0; i <= 36; i++) {
    assert.equal(set.has(i), true, `Number ${i} must exist on European wheel`);
  }
  // Check that 0 is at index 0 and 26 is at the last index
  assert.equal(EUROPEAN_WHEEL_NUMBERS[0], 0);
  assert.equal(EUROPEAN_WHEEL_NUMBERS[36], 26);
});

test('Color distribution matches European standard: 18 Red, 18 Black, 1 Green zero', () => {
  assert.equal(RED_NUMBERS.size, 18);
  assert.equal(NUMBERS_INFO[0].color, 'green');

  let redCount = 0;
  let blackCount = 0;
  for (let i = 1; i <= 36; i++) {
    const info = NUMBERS_INFO[i];
    if (info.color === 'red') redCount++;
    if (info.color === 'black') blackCount++;
  }
  assert.equal(redCount, 18);
  assert.equal(blackCount, 18);
});

test('Straight bet pays 35:1 on hit', () => {
  const bet: BetItem = {
    id: 'test-1',
    type: 'straight',
    label: 'Straight 17',
    numbers: [17],
    amount: 10,
    positionKey: 'num-17',
  };

  const winRes = evaluateBet(bet, 17, true);
  assert.equal(winRes.won, true);
  assert.equal(winRes.payout, 350); // 10 * 35
  assert.equal(winRes.returnedStake, 10);
  assert.equal(winRes.netProfit, 350);

  const loseRes = evaluateBet(bet, 18, true);
  assert.equal(loseRes.won, false);
  assert.equal(loseRes.payout, 0);
  assert.equal(loseRes.netProfit, -10);
});

test('Split bet pays 17:1 on either number', () => {
  const bet: BetItem = {
    id: 'test-split',
    type: 'split',
    label: 'Split 14-17',
    numbers: [14, 17],
    amount: 20,
    positionKey: 'split-14-17',
  };

  const winRes1 = evaluateBet(bet, 14, false);
  assert.equal(winRes1.won, true);
  assert.equal(winRes1.payout, 340); // 20 * 17

  const winRes2 = evaluateBet(bet, 17, false);
  assert.equal(winRes2.won, true);
  assert.equal(winRes2.payout, 340);

  const loseRes = evaluateBet(bet, 15, false);
  assert.equal(loseRes.won, false);
});

test('Outside bets (Red/Black, Even/Odd, Dozens) pay correctly', () => {
  const redBet: BetItem = {
    id: 'b-red',
    type: 'red',
    label: 'Red',
    numbers: Array.from(RED_NUMBERS),
    amount: 50,
    positionKey: 'outside-red',
  };

  // Winning number 32 is Red
  const winRed = evaluateBet(redBet, 32, true);
  assert.equal(winRed.won, true);
  assert.equal(winRed.payout, 50); // 1:1

  // Dozen 1 (1-12)
  const doz1Bet: BetItem = {
    id: 'b-doz1',
    type: 'dozen1',
    label: '1st 12',
    numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    amount: 30,
    positionKey: 'dozen-1',
  };

  const winDoz = evaluateBet(doz1Bet, 7, true);
  assert.equal(winDoz.won, true);
  assert.equal(winDoz.payout, 60); // 2:1
});

test('La Partage rule returns 50% on even-money bets when 0 hits', () => {
  const evenBet: BetItem = {
    id: 'b-even',
    type: 'even',
    label: 'Even',
    numbers: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36],
    amount: 100,
    positionKey: 'outside-even',
  };

  // With La Partage enabled
  const partageRes = evaluateBet(evenBet, 0, true);
  assert.equal(partageRes.won, false);
  assert.equal(partageRes.refund, 50); // half returned
  assert.equal(partageRes.netProfit, -50);

  // With La Partage disabled
  const standardRes = evaluateBet(evenBet, 0, false);
  assert.equal(standardRes.won, false);
  assert.equal(standardRes.refund, 0);
  assert.equal(standardRes.netProfit, -100);
});

test('Voisins du Zéro creates 9 chips across 17 numbers', () => {
  const bets = createVoisinsDuZeroBets(10);
  assert.equal(bets.length, 7); // 7 bet positions: 2 with 2 chips, 5 with 1 chip = 9 chips total
  const totalAmount = bets.reduce((sum, b) => sum + b.amount, 0);
  assert.equal(totalAmount, 90); // 9 chips * 10

  const covered = new Set<number>();
  for (const b of bets) {
    b.numbers.forEach((n) => covered.add(n));
  }
  assert.equal(covered.size, 17);
  // Must cover 0, 2, 3, 22, 25, etc.
  assert.equal(covered.has(0), true);
  assert.equal(covered.has(26), true);
  assert.equal(covered.has(22), true);
  assert.equal(covered.has(25), true);
});

test('Tiers du Cylindre creates 6 chips across 12 numbers', () => {
  const bets = createTiersBets(5);
  assert.equal(bets.length, 6);
  const totalAmount = bets.reduce((sum, b) => sum + b.amount, 0);
  assert.equal(totalAmount, 30); // 6 * 5

  const covered = new Set<number>();
  for (const b of bets) {
    b.numbers.forEach((n) => covered.add(n));
  }
  assert.equal(covered.size, 12);
  assert.equal(covered.has(27), true);
  assert.equal(covered.has(33), true);
});

test('Orphelins creates 5 chips across 8 numbers', () => {
  const bets = createOrphelinsBets(10);
  assert.equal(bets.length, 5);
  const totalAmount = bets.reduce((sum, b) => sum + b.amount, 0);
  assert.equal(totalAmount, 50);

  const covered = new Set<number>();
  for (const b of bets) {
    b.numbers.forEach((n) => covered.add(n));
  }
  assert.equal(covered.size, 8);
  assert.equal(covered.has(1), true);
  assert.equal(covered.has(17), true);
});

test('Jeu Zéro creates 4 chips across 7 numbers', () => {
  const bets = createJeuZeroBets(10);
  assert.equal(bets.length, 4);
  const totalAmount = bets.reduce((sum, b) => sum + b.amount, 0);
  assert.equal(totalAmount, 40);

  const covered = new Set<number>();
  for (const b of bets) {
    b.numbers.forEach((n) => covered.add(n));
  }
  assert.equal(covered.size, 7);
  assert.equal(covered.has(0), true);
  assert.equal(covered.has(26), true);
});

test('Neighbors bet places straight bets on center number and its wheel neighbors', () => {
  // Number 0 on wheel: neighbors with distance 2 are [3, 26, 0, 32, 15]
  const neighborBets = createNeighborBets(0, 2, 25);
  assert.equal(neighborBets.length, 5);
  const numbers = neighborBets.map((b) => b.numbers[0]);
  assert.deepEqual(numbers, [3, 26, 0, 32, 15]);
});

test('Statistics calculation tracks accurate counts and hot/cold numbers', () => {
  const history = [17, 17, 17, 0, 32, 26, 32];
  const stats = computeStatistics(history);
  assert.equal(stats.totalSpins, 7);
  assert.equal(stats.frequencyMap[17], 3);
  assert.equal(stats.hotNumbers[0], 17);
  assert.equal(stats.greenCount, 1);
});
