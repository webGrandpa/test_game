import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import CartoonButton from './CartoonButton';
import { t } from '../utils/i18n';

// 🔙 "მთავარ მენიუში" — აქამდე 6 ადგილას, 3 სხვადასხვა ვიზუალით იყო.
// variant: 'link' (პატარა ხაზგასმული ტექსტი) | 'button' (წითელი CartoonButton)
export default function BackToMenuButton({ variant = 'link', onPress, style }) {
  const router = useRouter();
  const handlePress = onPress || (() => router.back());

  if (variant === 'button') {
    return (
      <CartoonButton
        title={t('common.backToMenu')}
        variant="danger"
        onPress={handlePress}
        style={style}
      />
    );
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.linkButton, style]}
      accessibilityRole="button"
      accessibilityLabel={t('common.backToMenu')}
    >
      <Text style={styles.linkText}>{t('common.backToMenu')}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  linkButton: { marginTop: 20, padding: 10, alignItems: 'center' },
  linkText: {
    color: 'rgba(88, 87, 87, 0.7)',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
});
