import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import CartoonButton from './CartoonButton';
import { t } from '../utils/i18n';

export default function CustomAlert({ visible, title, message, buttons = [], onClose }) {
  if (!visible) return null;

  // 🔙 Android-ის hardware back-ით დახურვისას ერთღილაკიანი ალერტის action არ უნდა გამოგვრჩეს —
  // მაგ. "Room Not Found"-ის OK ღილაკი ნავიგაციას აკეთებს და მისი გამოტოვება ეკრანზე გვჭედავდა
  const handleRequestClose = () => {
    if (buttons.length === 1 && buttons[0].onPress) {
      buttons[0].onPress();
    }
    onClose();
  };

  return (
    <Modal transparent={true} visible={visible} animationType="fade" onRequestClose={handleRequestClose}>
      <View style={styles.overlay}>
        <View style={styles.alertBox}>
          {/* Header / Title */}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
          </View>

          {/* Body / Message */}
          <View style={styles.body}>
            <Text style={styles.message}>{message}</Text>
          </View>

          {/* Footer / Buttons */}
          <View style={styles.footer}>
            {buttons.length > 0 ? (
              buttons.map((btn, index) => (
                <CartoonButton
                  key={index}
                  title={btn.text}
                  variant={btn.style === 'cancel' ? 'secondary' : 'primary'}
                  onPress={() => {
                    if (btn.onPress) btn.onPress();
                    onClose(); // Always close after press
                  }}
                  style={{ minWidth: 100, marginHorizontal: 5 }}
                  textStyle={{ fontSize: 14 }}
                />
              ))
            ) : (
              <CartoonButton title={t('common.ok')} onPress={onClose} />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertBox: {
    width: '85%',
    maxWidth: 340,
    backgroundColor: 'white',
    borderRadius: 25,
    borderWidth: 4,
    borderColor: '#FFD700',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    elevation: 20,
  },
  header: {
    backgroundColor: '#FFD700',
    paddingVertical: 15,
    borderBottomWidth: 4,
    borderBottomColor: '#E6C200',
    alignItems: 'center',
  },
  title: {
    fontFamily: 'TitanOne_400Regular',
    fontSize: 24,
    color: '#FFF',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  body: {
    padding: 20,
    alignItems: 'center',
  },
  message: {
    fontFamily: 'TitanOne_400Regular',
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 20,
    paddingHorizontal: 10,
    flexWrap: 'wrap',
    gap: 10
  }
});
