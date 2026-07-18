import {
  isOnlineMode, isDuelMode, isBillSplitMode, isPartyMode, capacityFor, getRankChange
} from '../GameModes';

describe('GameModes helpers', () => {
  test('isOnlineMode', () => {
    expect(isOnlineMode('online_duel')).toBe(true);
    expect(isOnlineMode('online_royale')).toBe(true);
    expect(isOnlineMode('duel')).toBe(false);
    expect(isOnlineMode(undefined)).toBe(false);
  });

  test('isDuelMode matches both duel variants', () => {
    expect(isDuelMode('duel')).toBe(true);
    expect(isDuelMode('online_duel')).toBe(true);
    expect(isDuelMode('party')).toBe(false);
  });

  test('mode predicates', () => {
    expect(isBillSplitMode('bill_split')).toBe(true);
    expect(isPartyMode('party')).toBe(true);
  });

  test('capacityFor', () => {
    expect(capacityFor('duel')).toBe(2);
    expect(capacityFor('online_duel')).toBe(2);
    expect(capacityFor('online_royale')).toBe(5);
    expect(capacityFor('party')).toBe(5);
    expect(capacityFor('unknown_mode')).toBe(5); // fallback
  });

  test('getRankChange point table', () => {
    expect(getRankChange('online_duel', { isWinner: true, isPartOfTie: false })).toBe(25);
    expect(getRankChange('online_duel', { isWinner: false, isPartOfTie: false })).toBe(-15);
    expect(getRankChange('online_duel', { isWinner: false, isPartOfTie: true })).toBe(10);
    expect(getRankChange('online_royale', { isWinner: true, isPartOfTie: false })).toBe(100);
    expect(getRankChange('online_royale', { isWinner: false, isPartOfTie: false })).toBe(-10);
    expect(getRankChange('online_royale', { isWinner: false, isPartOfTie: true })).toBe(40);
    // არარეიტინგული რეჟიმები ქულებს არ ცვლიან
    expect(getRankChange('duel', { isWinner: true, isPartOfTie: false })).toBe(0);
  });
});
