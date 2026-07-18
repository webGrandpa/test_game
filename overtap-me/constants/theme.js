// 🎨 ერთიანი დიზაინ-ტოკენები — ფერები/ფონტები აქამდე ~114 ადგილას იყო hardcoded
import { Platform } from 'react-native';

export const COLORS = {
  // ბრენდი
  gold: '#FFD700',
  goldDark: '#E6C200',
  goldShadow: '#C77D00',

  // სემანტიკური
  green: '#4CD964',
  red: '#FF6B6B',
  redStrong: '#FF3B30',
  blue: '#4FACFE',
  deepBlue: '#007AFF',
  linkBlue: '#2196F3',
  orange: '#FFA500',

  // ტექსტი
  text: '#333',
  textMuted: '#888',
  textFaint: '#999',
  textSoft: '#555',
  white: '#FFFFFF',

  // ზედაპირები
  cardBg: 'rgba(255,255,255,0.15)',
  overlayDark: 'rgba(0,0,0,0.2)',
  overlayDarker: 'rgba(0,0,0,0.7)',
  overlayHeavy: 'rgba(0,0,0,0.85)',
  whiteFaint: 'rgba(255,255,255,0.3)',
  whiteSoft: 'rgba(255,255,255,0.7)',
  divider: '#eee',
  badgeBg: '#F0F0F0',
  disabled: '#BDC3C7',
};

export const FONTS = {
  title: 'TitanOne_400Regular',
};

// iOS/Android საერთო ჩრდილი — CartoonButton/CartoonIcon-ში ერთი და იგივე ბლოკი იყო
export const CARD_SHADOW = Platform.select({
  ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 2 },
  android: { elevation: 2 },
});

// ⏱️ დროის კონსტანტები — აქამდე magic numbers იყო კოდში მიმოფანტული
export const TIMINGS = {
  GAME_DURATION_S: 10,        // თამაშის ხანგრძლივობა წამებში
  COUNTDOWN_STEP_MS: 1200,    // 3-2-1 უკუთვლის ბიჯი
  TAP_FLUSH_MS: 500,          // ქულების batch-გაგზავნის ინტერვალი
  REACTION_CLEAR_MS: 2500,    // ემოჯი-რეაქციის ჩვენების ხანგრძლივობა
  AUTOSTART_DELAY_MS: 1500,   // ლობის ავტო-სტარტის დაყოვნება
  RESULTS_FALLBACK_MS: 12000, // results-ის fallback, თუ მოწინააღმდეგე არ ასრულებს
  NETWORK_TIMEOUT_MS: 15000,  // ქსელური ოპერაციების საერთო timeout
  MATCHMAKING_TIMEOUT_MS: 20000,
};
