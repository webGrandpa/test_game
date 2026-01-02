export const calculateBillSplit = (playersArray, totalBill) => {
  if (!playersArray || playersArray.length === 0) return [];
  const numericBill = parseFloat(totalBill);
  if (isNaN(numericBill) || numericBill <= 0) return playersArray.map(p => ({ ...p, amountToPay: "0.00" }));

  // 1. Calculate Total Taps in the Room
  const totalRoomTaps = playersArray.reduce((sum, p) => sum + p.score, 0);

  // Safety: If nobody tapped, split equally
  if (totalRoomTaps === 0) {
    const equalShare = (numericBill / playersArray.length).toFixed(2);
    return playersArray.map(p => ({ ...p, amountToPay: equalShare }));
  }

  // 2. Calculate "Inverse Share"
  // If I tapped A LOT, my inverse share is LOW.
  // Formula: (TotalRoomTaps - MyTaps)
  // Note: For 2 players, this flips the percentages perfectly.
  // For 3+ players, we need to normalize differently, but this standard inverse works well for fairness.
  
  const playersWithInverse = playersArray.map(p => {
    // If there are > 2 players, we sum (Total - Score) for everyone to get the denominator
    // Inverse Score = TotalRoomTaps - MyScore
    return { ...p, inverseScore: totalRoomTaps - p.score };
  });

  const sumInverseScores = playersWithInverse.reduce((sum, p) => sum + p.inverseScore, 0);

  // 3. Distribute Bill
  let calculatedPlayers = playersWithInverse.map(p => {
    // If one person did 100% of taps (sumInverse = 0 for others), handle gracefully
    const ratio = sumInverseScores === 0 ? (1/playersArray.length) : (p.inverseScore / sumInverseScores);
    return { ...p, rawShare: ratio * numericBill };
  });

  // 4. Rounding & Pennies
  let currentTotal = 0;
  calculatedPlayers = calculatedPlayers.map(p => {
    const formattedAmount = Math.floor(p.rawShare * 100) / 100;
    currentTotal += formattedAmount;
    return { ...p, amountToPay: formattedAmount };
  });

  let remainder = numericBill - currentTotal;
  remainder = Math.round(remainder * 100) / 100;
  let i = 0;
  
  // Give pennies to those paying the most (fairness)
  calculatedPlayers.sort((a,b) => b.rawShare - a.rawShare);
  
  while (remainder > 0.001) {
    calculatedPlayers[i].amountToPay += 0.01;
    remainder -= 0.01;
    i = (i + 1) % calculatedPlayers.length;
  }

  return calculatedPlayers.map(p => ({
    id: p.id,
    name: p.name,
    score: p.score,
    amountToPay: p.amountToPay.toFixed(2)
  }));
};