import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import CartoonIcon from '../../components/CartoonIcon';
import { t } from '../../utils/i18n';

export default function VSScreen({ players, playerId, countdown }) {
    // Find me and opponent
    const me = players.find(p => p.id === playerId);
    const opponent = players.find(p => p.id !== playerId); // In Duel, just take the first non-me


    return (
        <View style={styles.vsContainer}>
            {/* TOP SECTION: PLAYERS & VS */}
            <View style={styles.vsMatchup}>
                {/* OPPONENT (Top) */}
                <View style={styles.vsPlayerTop}>
                    <CartoonIcon text={opponent?.name ? opponent.name.charAt(0) : '?'} size={70} color="#FF6B6B" />
                    <Text style={styles.vsName}>{opponent ? opponent.name : t('vs.waiting')}</Text>

                    {opponent && (
                        <View style={styles.vsStats}>
                            <Text style={styles.vsRank}>🏆 {opponent.rank || 500}</Text>
                            <Text style={styles.vsSub}>{t('vs.winRate')}: {Math.round(((opponent.wins||0)/(opponent.gamesPlayed||1))*100)}%</Text>
                        </View>
                    )}
                </View>

                {/* VS BADGE (Compact) */}
                <View style={styles.vsBadge}>
                    <Text style={styles.vsText}>VS</Text>
                </View>

                {/* ME (Bottom) */}
                <View style={styles.vsPlayerBottom}>
                    <View style={styles.vsStats}>
                            <Text style={styles.vsRank}>🏆 {me?.rank || 500}</Text>
                            <Text style={styles.vsSub}>{t('vs.you')}</Text>
                    </View>
                    <Text style={styles.vsName}>{me?.name || '...'}</Text>
                    <CartoonIcon text={me?.name ? me.name.charAt(0) : '?'} size={70} color="#4FACFE" />
                </View>
            </View>

            {/* BOTTOM SECTION: COUNTDOWN */}
            <View style={styles.vsFooter}>
                    <Text style={styles.getReadyLabel}>{t('vs.getReady')}</Text>
                    <Text style={styles.countdownBig}>{countdown}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
  vsContainer: { flex: 1, justifyContent: 'space-between', paddingVertical: 20 },
  vsMatchup: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 }, // Condensed Top
  
  vsPlayerTop: { alignItems: 'center' },
  vsPlayerBottom: { alignItems: 'center' },
  
  vsName: { fontFamily: 'TitanOne_400Regular', color: 'white', fontSize: 24, marginVertical: 5, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 5 },
  vsStats: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 10 },
  vsRank: { color: '#FFD700', fontWeight: '900', fontSize: 16 },
  vsSub: { color: '#ccc', fontSize: 10, fontWeight: 'bold', marginTop: 2 },
  
  vsBadge: { 
      width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFD700', 
      justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: 'white',
      shadowColor: '#000', shadowOffset: {width:0, height:0}, shadowOpacity:0.5, shadowRadius: 10,
      zIndex: 10 // On top
  },
  vsText: { fontFamily: 'TitanOne_400Regular', fontSize: 24, color: '#C77D00' },
  
  vsFooter: { alignItems: 'center', paddingBottom: 40, height: 200, justifyContent: 'center' },
  getReadyLabel: { color: '#FFD700', fontSize: 24, fontFamily: 'TitanOne_400Regular', marginBottom: 10 },
  countdownBig: { fontSize: 100, fontWeight: '900', color: 'white', textShadowColor: 'black', textShadowRadius: 10 },
});
