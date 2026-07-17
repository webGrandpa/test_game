import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import SoundService from '../services/SoundService';
// [PURCHASES DISABLED - Not available in Georgia]
// import PremiumService from '../services/PremiumService';

export default function SettingsScreen() {
  const router = useRouter();
  const [soundOn, setSoundOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(true);
  
  // [PURCHASES DISABLED]
  // const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    // Load Audio State — ჯერ init-ს ველოდებით, თორემ შენახული პარამეტრების ნაცვლად
    // default-ები (ყველა ON) გამოჩნდება
    const loadAudioState = async () => {
      await SoundService.init();
      setSoundOn(SoundService.soundEnabled);
      setMusicOn(SoundService.musicEnabled);
      setHapticsOn(SoundService.hapticsEnabled);
    };
    loadAudioState();

    // [PURCHASES DISABLED]
    // PremiumService.initIAP();
    // checkPremium();
  }, []);

  // [PURCHASES DISABLED]
  // const checkPremium = async () => {
  //   const status = await PremiumService.isPremium();
  //   setIsPremium(status);
  // };

  const toggleSound = async () => {
    const newState = await SoundService.toggleSound();
    setSoundOn(newState);
  };

  const toggleMusic = async () => {
    const newState = await SoundService.toggleMusic();
    setMusicOn(newState);
  };

  const toggleHaptics = async () => {
    const newState = await SoundService.toggleHaptics();
    setHapticsOn(newState);
  };


  // const handleBuyPremium = async () => {
  //   const success = await PremiumService.buyPremium();
  //   if (!success) {
  //     showAlert("Error", "Could not start purchase. Please try again.");
  //   }
  // };

  // const handleRestore = async () => {
  //   const restored = await PremiumService.restorePurchases();
  //   if (restored) {
  //     await checkPremium();
  //     showAlert("Restore Successful", "Your Premium purchases have been restored! 👑");
  //   } else {
  //     showAlert(
  //       "No Purchases Found",
  //       "It looks like you haven't bought Premium yet.",
  //       [{ text: "Cancel", style: "cancel" }, { text: "Buy Now", onPress: handleBuyPremium }]
  //     );
  //   }
  // };

  return (
    <ScreenWrapper style={styles.container}>
      <Text style={styles.title}>SETTINGS</Text>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          
          {/* 1. MUSIC ROW */}
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>BACKGROUND MUSIC</Text>
              <Text style={styles.subLabel}>{musicOn ? "Playing" : "Muted"}</Text>
            </View>
            <Switch 
              trackColor={{ false: "#767577", true: "#4CD964" }}
              thumbColor={"#f4f3f4"}
              onValueChange={toggleMusic}
              value={musicOn}
            />
          </View>

          <View style={styles.divider} />

          {/* 2. SOUND EFFECTS ROW */}
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>SOUND EFFECTS</Text>
              <Text style={styles.subLabel}>{soundOn ? "On" : "Off"}</Text>
            </View>
            <Switch 
              trackColor={{ false: "#767577", true: "#4CD964" }}
              thumbColor={"#f4f3f4"}
              onValueChange={toggleSound}
              value={soundOn}
            />
          </View>

          <View style={styles.divider} />

          {/* 3. VIBRATION ROW */}
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>VIBRATION</Text>
              <Text style={styles.subLabel}>{hapticsOn ? "On" : "Off"}</Text>
            </View>
            <Switch 
              trackColor={{ false: "#767577", true: "#4CD964" }}
              thumbColor={"#f4f3f4"}
              onValueChange={toggleHaptics}
              value={hapticsOn}
            />
          </View>
        </View>

        {/* [PURCHASES DISABLED - Premium section hidden]
        <View style={[styles.card, styles.premiumCard]}>
          <View style={styles.row}>
             <Text style={styles.label}>ADS STATUS</Text>
             <Text style={[styles.statusText, {color: isPremium ? '#4CD964' : '#FF6B6B'}]}>
                {isPremium ? "PREMIUM 👑" : "ADS ON"}
             </Text>
          </View>
          
          {!isPremium && (
            <CartoonButton 
              title="REMOVE ADS" 
              subtitle="$1.99 - One Time"
              variant="primary" 
              onPress={handleBuyPremium}
              style={{marginTop: 15}}
            />
          )}

          <CartoonButton 
             title="RESTORE PURCHASE" 
             variant="secondary"
             style={{marginTop: 10}}
             onPress={handleRestore}
             textStyle={{fontSize: 16}}
          />
        </View>
        */}

        <View style={styles.footer}>
          {/* 👇 REPLACED RED TEXT WITH RED BUTTON */}
          <CartoonButton
             title="BACK TO MENU"
             variant="danger" // Assuming you have a danger or red variant
             onPress={() => router.back()}
             style={{ marginTop: 20 }}
          />

          {/* 📄 Privacy Policy — AdMob-იან აპს მოეთხოვება ხილული ბმული */}
          <TouchableOpacity onPress={() => Linking.openURL('https://webgrandpa.github.io/Overtap_Me/privacy.html').catch(() => {})}>
            <Text style={styles.privacyLink}>Privacy Policy</Text>
          </TouchableOpacity>

          {/* ვერსია app.json-იდან — ხელით განახლება აღარ სჭირდება */}
          <Text style={styles.version}>v{Constants.expoConfig?.version ?? ''}</Text>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  scrollContent: { paddingBottom: 40 },
  title: { fontSize: 40, fontFamily: 'TitanOne_400Regular', color: 'white', textAlign: 'center', marginBottom: 30, marginTop: 20 },
  
  card: { backgroundColor: 'white', borderRadius: 20, padding: 20, marginBottom: 20 },
  premiumCard: { borderWidth: 4, borderColor: '#FFD700' }, 
  
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 10 },
  
  label: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  subLabel: { fontSize: 12, color: '#888' },
  statusText: { fontSize: 18, fontWeight: '900' },

  footer: { marginTop: 10, alignItems: 'center', gap: 5 },
  privacyLink: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: 'bold', textDecorationLine: 'underline', marginTop: 15 },
  version: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 'bold', marginTop: 10 },
});