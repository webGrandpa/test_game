// utils/gameMath.js

/**
 * Calculates how much each player pays based on an Inverse Weighted formula.
 * The higher the score, the less they pay.
 * * @param {Array} playersArray - Array of player objects: [{ id: 'abc', score: 150, name: 'P1' }, ...]
 * @param {number} totalBill - The total amount to split (e.g., 50.00)
 * @returns {Array} - The playersArray with an added 'amountToPay' property.
 */
export const calculateBillSplit = (playersArray, totalBill) => {
  if (!playersArray || playersArray.length === 0) return [];
  if (totalBill <= 0) return playersArray.map(p => ({ ...p, amountToPay: 0 }));

  // 1. Find the Max Score in the lobby
  const maxScore = Math.max(...playersArray.map((p) => p.score));

  // 2. Calculate Inverse Weights
  // Formula: Weight = (MaxScore - PlayerScore) + 1
  // +1 prevents 0 weight for the winner
  const playersWithWeights = playersArray.map((player) => {
    const weight = maxScore - player.score + 1;
    return { ...player, weight };
  });

  // 3. Sum all weights
  const totalWeight = playersWithWeights.reduce((sum, p) => sum + p.weight, 0);

  // 4. Calculate raw share based on weight
  let calculatedPlayers = playersWithWeights.map((player) => {
    // rawShare is the precise floating point number
    const rawShare = (player.weight / totalWeight) * totalBill;
    return { ...player, rawShare };
  });

  // 5. Handle Currency Rounding (The "Penny Problem")
  // We floor values to 2 decimals first to ensure we don't overcharge.
  let currentTotal = 0;
  
  calculatedPlayers = calculatedPlayers.map(p => {
    const formattedAmount = Math.floor(p.rawShare * 100) / 100;
    currentTotal += formattedAmount;
    return { ...p, amountToPay: formattedAmount };
  });

  // 6. Distribute the remainder (cents left over)
  // Because we floored down, currentTotal will be slightly less than totalBill
  let remainder = totalBill - currentTotal;
  
  // Fix floating point precision on remainder (e.g. 0.0099999 -> 0.01)
  remainder = Math.round(remainder * 100) / 100;

  // Give the remainder pennies to the players with the highest "decimal remainder"
  // or simply the ones paying the most (the losers) to be fair.
  // Here, we simply add 0.01 to the first few players until remainder is gone.
  let i = 0;
  while (remainder > 0.001) { // while remainder > 0 cents
    calculatedPlayers[i].amountToPay += 0.01;
    // Fix precision again after addition
    calculatedPlayers[i].amountToPay = Math.round(calculatedPlayers[i].amountToPay * 100) / 100;
    
    remainder -= 0.01;
    i = (i + 1) % calculatedPlayers.length;
  }

  // Return cleaned array (remove temp properties)
  return calculatedPlayers.map(({ id, name, score, amountToPay }) => ({
    id,
    name,
    score,
    amountToPay: amountToPay.toFixed(2), // Return as string '12.50' for UI
  }));
};