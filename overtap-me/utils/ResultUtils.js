
export const calculateBillSplit = (players, totalBill, method) => {
    if (players.length === 0) return [];

    let sortedPlayers = [...players].sort((a, b) => b.score - a.score); // Winner first

    // 1️⃣ LOSER PAYS ALL
    if (method === 'loser_all') {
        const loserIndex = sortedPlayers.length - 1;
        return sortedPlayers.map((p, index) => ({
            ...p,
            payAmount: index === loserIndex ? totalBill.toFixed(2) : "0.00"
        }));
    }

    // 2️⃣ WINNER FREE (Winner pays 0, others split)
    if (method === 'winner_free') {
        // Winner (Index 0) pays 0
        const winner = { ...sortedPlayers[0], payAmount: "0.00" };
        
        // Others split the bill normally
        const others = sortedPlayers.slice(1);
        const othersCalculated = calculateStandardSplit(others, totalBill);
        
        return [winner, ...othersCalculated];
    }

    // 3️⃣ BILL SPLIT (Standard - Weighted)
    return calculateStandardSplit(sortedPlayers, totalBill);
  };

  const calculateStandardSplit = (players, totalBill) => {
    // 1. Calculate "Inverse Weights" (1 / score)
    const playersWithWeights = players.map(p => ({
        ...p,
        weight: 1 / (p.score + 5) // +5 makes the curve less extreme
    }));

    // 2. Sum of all weights
    const totalWeight = playersWithWeights.reduce((sum, p) => sum + p.weight, 0);

    // 3. Distribute Bill
    return playersWithWeights.map(p => {
        const share = p.weight / totalWeight;
        const payAmount = (share * totalBill).toFixed(2);
        return { ...p, payAmount };
    }).sort((a, b) => b.score - a.score);
  };
