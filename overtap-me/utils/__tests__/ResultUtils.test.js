import { calculateBillSplit } from '../ResultUtils';

const players = (scores) => scores.map((score, i) => ({ id: `p${i}`, name: `P${i}`, score }));

const sum = (result) => result.reduce((acc, p) => acc + parseFloat(p.payAmount), 0);

describe('calculateBillSplit', () => {
  test('returns [] for empty players', () => {
    expect(calculateBillSplit([], 30, 'standard')).toEqual([]);
    expect(calculateBillSplit(null, 30, 'standard')).toEqual([]);
  });

  test('single player pays the whole bill (standard)', () => {
    const result = calculateBillSplit(players([10]), 30, 'standard');
    expect(result).toHaveLength(1);
    expect(result[0].payAmount).toBe('30.00');
  });

  test('rows always sum exactly to the bill (rounding drift fix)', () => {
    // 3 მოთამაშე + 10.00 — ძველი ვერსია 9.99-ს ან 10.01-ს აბრუნებდა
    for (const bill of [10, 30, 99.99, 0.01]) {
      const result = calculateBillSplit(players([50, 20, 5]), bill, 'standard');
      expect(sum(result)).toBeCloseTo(bill, 2);
    }
  });

  test('higher score pays less (standard)', () => {
    const result = calculateBillSplit(players([100, 10]), 30, 'standard');
    const winner = result.find(p => p.score === 100);
    const loser = result.find(p => p.score === 10);
    expect(parseFloat(winner.payAmount)).toBeLessThan(parseFloat(loser.payAmount));
  });

  test('winner_free: winner pays 0, others cover the bill', () => {
    const result = calculateBillSplit(players([100, 50, 10]), 60, 'winner_free');
    expect(result[0].payAmount).toBe('0.00');
    expect(sum(result)).toBeCloseTo(60, 2);
  });

  test('loser_all: last place pays everything', () => {
    const result = calculateBillSplit(players([100, 50, 10]), 45, 'loser_all');
    expect(result[0].payAmount).toBe('0.00');
    expect(result[1].payAmount).toBe('0.00');
    expect(result[2].payAmount).toBe('45.00');
  });

  test('negative bill is clamped to 0', () => {
    const result = calculateBillSplit(players([10, 5]), -50, 'standard');
    expect(sum(result)).toBe(0);
  });

  test('winner is sorted first', () => {
    const result = calculateBillSplit(players([5, 100, 50]), 30, 'standard');
    expect(result[0].score).toBe(100);
  });
});
