// 🎮 თამაშის რეჟიმების ერთადერთი წყარო — აქამდე პრედიკატები ~15 ადგილას იყო
// გაფანტული და ერთმანეთს არ ემთხვეოდა (includes('duel') vs === 'online_duel')

export const GAME_MODES = {
  duel:          { capacity: 2, online: false, ranked: false },
  party:         { capacity: 5, online: false, ranked: false },
  bill_split:    { capacity: 5, online: false, ranked: false },
  online_duel:   { capacity: 2, online: true,  ranked: true },
  online_royale: { capacity: 5, online: true,  ranked: true },
};

const modeOf = (mode) => GAME_MODES[mode] || { capacity: 5, online: false, ranked: false };

export const isOnlineMode = (mode) => modeOf(mode).online;
export const isRankedMode = (mode) => modeOf(mode).ranked;
export const isDuelMode = (mode) => mode === 'duel' || mode === 'online_duel';
export const isBillSplitMode = (mode) => mode === 'bill_split';
export const isPartyMode = (mode) => mode === 'party';
export const capacityFor = (mode) => modeOf(mode).capacity;

// 🏆 რანკის ქულების ცხრილი — აქამდე results-ის map-ში იყო ჩაფლული
const RANK_POINTS = {
  online_duel:   { win: 25,  lose: -15, tie: 10 },
  online_royale: { win: 100, lose: -10, tie: 40 },
};

export const getRankChange = (mode, { isWinner, isPartOfTie }) => {
  const points = RANK_POINTS[mode];
  if (!points) return 0;
  if (isPartOfTie) return points.tie;
  return isWinner ? points.win : points.lose;
};
