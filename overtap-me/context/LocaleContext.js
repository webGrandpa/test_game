// 🌍 ენის ცოცხალი გადართვა: locale-ის შეცვლა key-ს ცვლის root View-ზე (_layout),
// რაც მთელ ხეს ხელახლა არენდერებს — t()-ის ყველა გამოძახება ახალ ენაზე გადადის.
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getLocale, setLocale as persistLocale, initLocale } from '../utils/i18n';

const LocaleContext = createContext(null);

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(getLocale());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // შენახული ენა ჯერ უნდა ჩაიტვირთოს და მერე დავრენდეროთ — თორემ cold start-ზე
    // აპი ჯერ device-ენაზე აეწყობოდა და წამში remount-ით გადაერთვებოდა (deep link-ს კარგავდა)
    initLocale().then((applied) => {
      setLocaleState(applied);
      setReady(true);
    });
  }, []);

  const changeLocale = useCallback(async (next) => {
    const applied = await persistLocale(next);
    setLocaleState(applied);
  }, []);

  if (!ready) return null; // splash ისედაც ფონტებს ელოდება — ეს წამიერია

  return (
    <LocaleContext.Provider value={{ locale, changeLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale must be used inside LocaleProvider');
  return context;
}
