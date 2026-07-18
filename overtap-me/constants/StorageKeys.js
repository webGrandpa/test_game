// 🔑 AsyncStorage-ის ყველა გასაღები ერთ ადგილას — ლიტერალის typo ჩუმ null-ს აბრუნებდა
export const STORAGE_KEYS = {
  USER_NAME: 'userName',
  USER_STATS: 'user_stats_v1',
  DEVICE_USER_ID: 'device_user_id',
  SOUND: 'settings_sound',
  MUSIC: 'settings_music',
  HAPTICS: 'settings_haptics',
  LOCALE: 'settings_locale',
};

export const rankKey = (userId) => `rank_${userId}`;
