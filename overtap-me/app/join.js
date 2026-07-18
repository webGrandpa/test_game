import React, { useState } from 'react';
import { View, StyleSheet, TextInput, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import ScreenTitle from '../components/ScreenTitle';
import BackToMenuButton from '../components/BackToMenuButton';
import { useAlert } from '../context/AlertContext';
import { COLORS, FONTS } from '../constants/theme';
import { t } from '../utils/i18n';

const ROOM_CODE_LENGTH = 4;

export default function JoinRoom() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [roomCode, setRoomCode] = useState('');

  const handleJoin = () => {
    Keyboard.dismiss();

    if (!roomCode || roomCode.length < ROOM_CODE_LENGTH) {
      showAlert(t('join.missingCode'), t('join.missingCodeMsg'));
      return;
    }
    router.push(`/lobby/${roomCode.toUpperCase().trim()}`);
  };

  return (
    <ScreenWrapper style={styles.container} variant="home">
      <ScreenTitle size={32} style={styles.title}>{t('join.title')}</ScreenTitle>

      <TextInput
        style={styles.input}
        placeholder={t('join.placeholder')}
        placeholderTextColor="#ccc"
        autoCapitalize="characters"
        maxLength={ROOM_CODE_LENGTH}
        value={roomCode}
        onChangeText={setRoomCode}
        accessibilityLabel={t('join.subtitle')}
      />

      <View style={styles.footer}>
        <CartoonButton title={t('join.joinButton')} onPress={handleJoin} />
        <BackToMenuButton variant="button" style={{ marginTop: 20 }} />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { marginBottom: 20 },

  input: {
    backgroundColor: COLORS.white, width: 200, height: 80,
    borderRadius: 20, textAlign: 'center',
    fontSize: 40, fontWeight: 'bold', letterSpacing: 5,
    marginBottom: 40, color: COLORS.text,
    borderWidth: 4, borderColor: COLORS.gold,
    fontFamily: FONTS.title
  },

  footer: { width: '100%', maxWidth: 300, alignItems: 'center' },
});
