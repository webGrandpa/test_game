import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, TouchableOpacity, Linking } from 'react-native';
import Constants from 'expo-constants';
import ScreenWrapper from '../components/ScreenWrapper';
import ScreenTitle from '../components/ScreenTitle';
import BackToMenuButton from '../components/BackToMenuButton';
import SoundService from '../services/SoundService';
import { COLORS } from '../constants/theme';
import { t, SUPPORTED_LOCALES } from '../utils/i18n';
import { useLocale } from '../context/LocaleContext';

const PRIVACY_POLICY_URL = 'https://webgrandpa.github.io/Overtap_Me/privacy.html';

const LOCALE_LABELS = { en: 'English', ka: 'ქართული' };

export default function SettingsScreen() {
  const { locale, changeLocale } = useLocale();
  const [soundOn, setSoundOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);

  useEffect(() => {
    // init run-once-ია — აპის სტარტზე უკვე შესრულდა, აქ მხოლოდ ქეშირებულ promise-ს ველოდებით
    const loadAudioState = async () => {
      await SoundService.init();
      setSoundOn(SoundService.soundEnabled);
      setMusicOn(SoundService.musicEnabled);
      setHapticsOn(SoundService.hapticsEnabled);
    };
    loadAudioState();
  }, []);

  const toggleSound = async () => {
    setSoundOn(await SoundService.toggleSound());
  };

  const toggleMusic = async () => {
    setMusicOn(await SoundService.toggleMusic());
  };

  const toggleHaptics = async () => {
    setHapticsOn(await SoundService.toggleHaptics());
  };

  return (
    <ScreenWrapper style={styles.container}>
      <ScreenTitle size={40} style={styles.title}>{t('settings.title')}</ScreenTitle>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>

          {/* 1. MUSIC */}
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>{t('settings.music')}</Text>
              <Text style={styles.subLabel}>{musicOn ? t('settings.musicOn') : t('settings.musicOff')}</Text>
            </View>
            <Switch
              trackColor={{ false: '#767577', true: COLORS.green }}
              thumbColor="#f4f3f4"
              onValueChange={toggleMusic}
              value={musicOn}
              accessibilityLabel={t('settings.a11yMusicSwitch')}
            />
          </View>

          <View style={styles.divider} />

          {/* 2. SOUND EFFECTS */}
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>{t('settings.sound')}</Text>
              <Text style={styles.subLabel}>{soundOn ? t('settings.on') : t('settings.off')}</Text>
            </View>
            <Switch
              trackColor={{ false: '#767577', true: COLORS.green }}
              thumbColor="#f4f3f4"
              onValueChange={toggleSound}
              value={soundOn}
              accessibilityLabel={t('settings.a11ySoundSwitch')}
            />
          </View>

          <View style={styles.divider} />

          {/* 3. VIBRATION */}
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>{t('settings.vibration')}</Text>
              <Text style={styles.subLabel}>{hapticsOn ? t('settings.on') : t('settings.off')}</Text>
            </View>
            <Switch
              trackColor={{ false: '#767577', true: COLORS.green }}
              thumbColor="#f4f3f4"
              onValueChange={toggleHaptics}
              value={hapticsOn}
              accessibilityLabel={t('settings.a11yVibrationSwitch')}
            />
          </View>

          <View style={styles.divider} />

          {/* 4. 🌍 LANGUAGE */}
          <View style={styles.row}>
            <Text style={styles.label}>{t('settings.language')}</Text>
            <View style={styles.langGroup}>
              {SUPPORTED_LOCALES.map((code) => (
                <TouchableOpacity
                  key={code}
                  onPress={() => changeLocale(code)}
                  style={[styles.langButton, locale === code && styles.langButtonActive]}
                  accessibilityRole="button"
                  accessibilityLabel={LOCALE_LABELS[code]}
                  accessibilityState={{ selected: locale === code }}
                >
                  <Text style={[styles.langText, locale === code && styles.langTextActive]}>
                    {LOCALE_LABELS[code]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <BackToMenuButton variant="button" style={{ marginTop: 20 }} />

          {/* 📄 Privacy Policy — AdMob-იან აპს მოეთხოვება ხილული ბმული */}
          <TouchableOpacity
            onPress={() => Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})}
            accessibilityRole="link"
            accessibilityLabel={t('settings.privacyPolicy')}
          >
            <Text style={styles.privacyLink}>{t('settings.privacyPolicy')}</Text>
          </TouchableOpacity>

          {/* ვერსია app.json-იდან — ხელით განახლება არ სჭირდება */}
          <Text style={styles.version}>v{Constants.expoConfig?.version ?? ''}</Text>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  scrollContent: { paddingBottom: 40 },
  title: { marginBottom: 30, marginTop: 20 },

  card: { backgroundColor: COLORS.white, borderRadius: 20, padding: 20, marginBottom: 20 },

  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  divider: { height: 1, backgroundColor: COLORS.divider, marginVertical: 10 },

  label: { fontSize: 16, fontWeight: 'bold', color: COLORS.text },
  subLabel: { fontSize: 12, color: COLORS.textMuted },

  langGroup: { flexDirection: 'row', gap: 8 },
  langButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 15,
    backgroundColor: COLORS.badgeBg,
  },
  langButtonActive: { backgroundColor: COLORS.green },
  langText: { fontSize: 13, fontWeight: 'bold', color: COLORS.textSoft },
  langTextActive: { color: COLORS.white },

  footer: { marginTop: 10, alignItems: 'center', gap: 5 },
  privacyLink: { color: COLORS.whiteSoft, fontSize: 13, fontWeight: 'bold', textDecorationLine: 'underline', marginTop: 15 },
  version: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 'bold', marginTop: 10 },
});
