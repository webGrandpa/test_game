// 🌍 ლოკალიზაცია: ინგლისური (fallback) + ქართული.
// ენა ავტომატურად დგინდება მოწყობილობიდან; settings-ში ხელით გადაირთვება და ინახება.
import { I18n } from 'i18n-js';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/StorageKeys';
import en from '../locales/en';
import ka from '../locales/ka';

export const SUPPORTED_LOCALES = ['en', 'ka'];

const i18n = new I18n({ en, ka });
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

const deviceLocale = Localization.getLocales?.()[0]?.languageCode;
i18n.locale = SUPPORTED_LOCALES.includes(deviceLocale) ? deviceLocale : 'en';

export const t = (key, options) => i18n.t(key, options);

export const getLocale = () => i18n.locale;

// შენახული არჩევანის აღდგენა აპის სტარტზე (device-default-ზე მაღლა დგას)
export const initLocale = async () => {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.LOCALE);
    if (saved && SUPPORTED_LOCALES.includes(saved)) {
      i18n.locale = saved;
    }
  } catch {
    // ლოკალის წაკითხვის ჩავარდნა კრიტიკული არაა — default რჩება
  }
  return i18n.locale;
};

export const setLocale = async (locale) => {
  if (!SUPPORTED_LOCALES.includes(locale)) return i18n.locale;
  i18n.locale = locale;
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.LOCALE, locale);
  } catch {
    // შენახვის ჩავარდნა მხოლოდ შემდეგ სესიაზე აისახება
  }
  return locale;
};
