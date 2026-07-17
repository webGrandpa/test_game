import React from 'react';
import { View, StyleSheet, SafeAreaView, Platform, StatusBar, ImageBackground } from 'react-native';
import BottomBannerAd from './BottomBannerAd';
// [PURCHASES DISABLED - Not available in Georgia]
// import PremiumService from '../services/PremiumService';

// 🎨 თემატური ფონები — variant prop-ი აქამდე იგნორირებული იყო და ყველა ეკრანი ერთნაირი ჩანდა
const BG_VARIANTS = {
  home:       require('../assets/images/bg_home.jpeg'),
  blue:       require('../assets/images/bg_duel.jpeg'),
  bill_split: require('../assets/images/bg_bill.jpeg'),
  universal:  require('../assets/images/bg_universal.jpeg'),
};

export default function ScreenWrapper({ children, style, variant }) {
  // [PURCHASES DISABLED] — ads always show, premium check removed
  // const [isPremium, setIsPremium] = useState(true);
  // useEffect(() => {
  //   PremiumService.isPremium().then(setIsPremium);
  // }, []);
  const isPremium = false;

  const bgSource = BG_VARIANTS[variant] || BG_VARIANTS.universal;

  return (
    <ImageBackground source={bgSource} style={styles.background} resizeMode="cover">
      {/* Light overlay to ensure text contrast */}
      <View style={styles.overlay}>
        <SafeAreaView style={styles.safeArea}>
          
          {/* Main Content — extra bottom padding when banner is visible */}
          <View style={[{ flex: 1, width: '100%', paddingBottom: isPremium ? 0 : 60 }, style]}> 
            {children}
          </View>

          {/* Ad Banner (hidden for premium users) */}
          {!isPremium && <BottomBannerAd />}

        </SafeAreaView>
      </View>
      <StatusBar barStyle="light-content" />
    </ImageBackground>
  );
}

/*
  🎨 ASSET GUIDANCE:
  - Backgrounds: assets/images/ (bg_home.jpeg, bg_universal.jpeg, etc.)
  - Icons: assets/images/ (icon.png, badge_vip.png)
  - To change seasons: Overwrite these files with new themed images!
*/

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#1E90FF', // changed to a darker blue for fallback
  },
  overlay: {
    flex: 1,
    // 👇 Darker overlay for better white text contrast
    backgroundColor: 'rgba(0,0,0, 0.2)', 
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 35 : 0, 
    alignItems: 'center', 
  },
});