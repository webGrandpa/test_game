/**
 * 💰 ანგარიშის გაყოფის ლოგიკა (bill_split რეჟიმი).
 * payAmount ყოველთვის string-ია ("12.50") — UI პირდაპირ $-ით აჩვენებს.
 * დამრგვალება ცენტებში ხდება და ნაშთი ბოლო (ყველაზე ნაკლებქულიან) მოთამაშეს ეკისრება,
 * რომ სტრიქონების ჯამი ზუსტად უდრიდეს ანგარიშს (აქამდე 30.00-ის ნაცვლად 29.99 გამოდიოდა).
 */
export const calculateBillSplit = (players, totalBill, method) => {
    if (!players || players.length === 0) return [];

    const bill = Math.max(0, Number(totalBill) || 0); // 🛡️ უარყოფითი/არარიცხვი → 0
    const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0)); // Winner first

    // 1️⃣ LOSER PAYS ALL
    if (method === 'loser_all') {
        const loserIndex = sortedPlayers.length - 1;
        return sortedPlayers.map((p, index) => ({
            ...p,
            payAmount: index === loserIndex ? bill.toFixed(2) : '0.00'
        }));
    }

    // 2️⃣ WINNER FREE (გამარჯვებული 0-ს იხდის, დანარჩენები ინაწილებენ)
    if (method === 'winner_free') {
        const winner = { ...sortedPlayers[0], payAmount: '0.00' };
        const others = calculateStandardSplit(sortedPlayers.slice(1), bill);
        return [winner, ...others];
    }

    // 3️⃣ STANDARD (შეწონილი: მეტი ტაპი = ნაკლები გადასახადი)
    return calculateStandardSplit(sortedPlayers, bill);
};

function calculateStandardSplit(players, totalBill) {
    if (players.length === 0) return [];

    // 1. ინვერსიული წონები — +5 მრუდს არბილებს; ქულა 0-ს ქვემოთ არ ეშვება
    const playersWithWeights = players.map(p => ({
        ...p,
        weight: 1 / (Math.max(0, p.score || 0) + 5)
    }));

    const totalWeight = playersWithWeights.reduce((sum, p) => sum + p.weight, 0);

    // 2. განაწილება ცენტებში — float-დამრგვალების drift-ის გარეშე
    const totalCents = Math.round(totalBill * 100);
    let assignedCents = 0;

    const result = playersWithWeights
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .map(p => ({ ...p, shareCents: Math.round((p.weight / totalWeight) * totalCents) }));

    result.forEach(p => { assignedCents += p.shareCents; });

    // 3. ნაშთი (±რამდენიმე ცენტი) ბოლო მოთამაშეს — ჯამი ზუსტად უდრის ანგარიშს
    const remainder = totalCents - assignedCents;
    if (result.length > 0) {
        result[result.length - 1].shareCents = Math.max(0, result[result.length - 1].shareCents + remainder);
    }

    return result.map(({ shareCents, weight, ...p }) => ({
        ...p,
        payAmount: (shareCents / 100).toFixed(2)
    }));
}
