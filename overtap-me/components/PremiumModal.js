import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Image } from 'react-native';
import CartoonButton from './CartoonButton';

export default function PremiumModal({ visible, onClose, onBuy }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.container}>
          
          <Text style={styles.title}>BECOME A LEGEND</Text>
          
          <View style={styles.benefitList}>
            <BenefitRow icon="🚫" text="NO ADS EVER" />
            <BenefitRow icon="💎" text="LUXURY GOLD ICON" />
            <BenefitRow icon="✨" text="SHINY NAME STYLE" />
            <BenefitRow icon="👑" text="SUPPORT DEVELOPER" />
          </View>

          <CartoonButton 
            title="UNLOCK FOR $1.99" 
            variant="primary" // Gold
            onPress={onBuy}
            style={{ marginBottom: 10 }}
          />

          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeText}>NO THANKS, I LIKE ADS</Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
}

function BenefitRow({ icon, text }) {
  return (
    <View style={styles.row}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  container: { backgroundColor: 'white', width: '100%', maxWidth: 350, borderRadius: 25, padding: 25, alignItems: 'center', borderWidth: 4, borderColor: '#FFD700' },
  title: { fontFamily: 'TitanOne_400Regular', fontSize: 28, color: '#333', marginBottom: 20, textAlign: 'center' },
  benefitList: { width: '100%', marginBottom: 25 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, backgroundColor: '#f9f9f9', padding: 10, borderRadius: 12 },
  icon: { fontSize: 24, marginRight: 15 },
  text: { fontSize: 16, fontWeight: '900', color: '#444', letterSpacing: 1 },
  closeText: { color: '#999', fontWeight: 'bold', fontSize: 12, marginTop: 10, textDecorationLine: 'underline' }
});