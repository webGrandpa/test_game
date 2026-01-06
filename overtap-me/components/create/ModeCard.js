import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';

export default function ModeCard({ mode, title, icon, subtitle, selectedMode, onSelect }) {
  const isSelected = selectedMode === mode;
  return (
    <TouchableOpacity 
      activeOpacity={0.9}
      onPress={() => onSelect(mode)}
      style={[styles.card, isSelected && styles.cardSelected]}
    >
      <Image source={icon} style={styles.cardIcon} resizeMode="contain" />
      <View style={styles.cardTextContainer}>
          <Text style={[styles.cardTitle, isSelected && styles.textSelected]}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      {isSelected && <View style={styles.checkRing} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { 
    flex: 1, backgroundColor: 'white', borderRadius: 20, 
    padding: 8, 
    alignItems: 'center', justifyContent: 'center', 
    minHeight: 50, 
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3
  },
  cardSelected: { 
    backgroundColor: 'white', 
    transform: [{scale: 1.02}],
    borderWidth: 3, borderColor: '#FFD700'
  },
  cardIcon: { 
    width: 150, height: 150, 
    marginTop: -35,
    marginBottom: -35, 
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 4,
  }, 
  cardTextContainer: { alignItems: 'center', marginTop: 10, marginBottom: 5 },
  cardTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 13, color: '#444', textAlign: 'center' },
  textSelected: { color: '#000' },
  cardSubtitle: { fontSize: 10, color: '#888', fontWeight: '600', textAlign: 'center', marginTop: 2 },
  
  checkRing: { position: 'absolute', top: 6, right: 6, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFD700' },
});
