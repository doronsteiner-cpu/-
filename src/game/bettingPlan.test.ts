import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceBettingPlan,
  buildPlanBets,
  createInitialPlanRuntime,
} from './bettingPlan';
import { BettingPlanConfig } from '../types/roulette';

test('Betting plan multiplies stake and adds numbers after configured loss rounds', () => {
  const config: BettingPlanConfig = {
    enabled: true,
    selectedNumbers: [17, 20],
    initialStake: 10,
    lossTriggerRounds: 2,
    betMultiplier: 2,
    numberChangeMode: 'add',
    numbersToChange: [32, 0],
    numberChangeCount: 1,
    resetToBaseOnWin: true,
    resetNumbersOnWin: true,
    winTriggerRounds: 1,
    reduceBaseOnWinPercent: 0,
  };

  let rt = createInitialPlanRuntime(config);
  assert.deepEqual(rt.activeNumbers, [17, 20]);
  assert.equal(rt.currentStake, 10);

  // 1st loss: counter goes to 1/2, no change yet
  rt = advanceBettingPlan(config, rt, false);
  assert.equal(rt.lossesSinceChange, 1);
  assert.equal(rt.currentStake, 10);
  assert.deepEqual(rt.activeNumbers, [17, 20]);

  // 2nd loss: triggers x2 and adds 32
  rt = advanceBettingPlan(config, rt, false);
  assert.equal(rt.lossesSinceChange, 0);
  assert.equal(rt.currentStake, 20);
  assert.deepEqual(rt.activeNumbers, [17, 20, 32]);

  // Win: resets stake to base ($10) and numbers to [17, 20]
  rt = advanceBettingPlan(config, rt, true);
  assert.equal(rt.currentStake, 10);
  assert.deepEqual(rt.activeNumbers, [17, 20]);
});

test('Betting plan removes numbers without dropping below 1 and reduces base by % after winTriggerRounds', () => {
  const config: BettingPlanConfig = {
    enabled: true,
    selectedNumbers: [5, 10, 15],
    initialStake: 20,
    lossTriggerRounds: 1,
    betMultiplier: 1.5,
    numberChangeMode: 'remove',
    numbersToChange: [],
    numberChangeCount: 1,
    resetToBaseOnWin: true,
    resetNumbersOnWin: false,
    winTriggerRounds: 2,
    reduceBaseOnWinPercent: 25,
  };

  let rt = createInitialPlanRuntime(config);
  rt = advanceBettingPlan(config, rt, false);
  assert.equal(rt.currentStake, 30);
  assert.deepEqual(rt.activeNumbers, [5, 10]);

  // 1st win: winTriggerRounds is 2, so wait for 2nd win
  rt = advanceBettingPlan(config, rt, true);
  assert.equal(rt.winsSinceChange, 1);
  assert.equal(rt.currentBaseStake, 20);
  assert.equal(rt.currentStake, 30);

  // 2nd win: base drops 25% (20 -> 15) and stake resets to new base (15)
  rt = advanceBettingPlan(config, rt, true);
  assert.equal(rt.winsSinceChange, 0);
  assert.equal(rt.currentBaseStake, 15);
  assert.equal(rt.currentStake, 15);
  assert.deepEqual(rt.activeNumbers, [5, 10]);
});

test('buildPlanBets generates straight-up bets with num-{n} positionKeys', () => {
  const bets = buildPlanBets([0, 17, 17], 25);
  assert.equal(bets.length, 2);
  assert.equal(bets[0].positionKey, 'num-0');
  assert.equal(bets[0].amount, 25);
  assert.equal(bets[1].positionKey, 'num-17');
  assert.equal(bets[1].amount, 25);
});
