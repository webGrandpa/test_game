import React from 'react';
import { Text, ActivityIndicator, StyleSheet } from 'react-native';
import ScreenWrapper from './ScreenWrapper';
import { COLORS, FONTS } from '../constants/theme';

// ⏳ ჩატვირთვის ეკრანი — lobby/results/leaderboard-ში ერთი და იგივე ბლოკი იყო
export default function LoadingScreen({ message, variant }) {
  return (
    <ScreenWrapper style={styles.center} variant={variant}>
      <ActivityIndicator size="large" color={COLORS.white} />
      {!!message && <Text style={styles.text}>{message}</Text>}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  text: { color: COLORS.white, marginTop: 10, fontSize: 18, fontFamily: FONTS.title },
});
