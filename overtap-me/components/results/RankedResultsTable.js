import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { isOnlineMode, getRankChange } from '../../constants/GameModes';
import { t } from '../../utils/i18n';

export default function RankedResultsTable({ calculatedPlayers, gameMode, isTie }) {
    const isOnline = isOnlineMode(gameMode);

    return (
        <View style={styles.resultsCard}>
                <Text style={styles.cardHeader}>{t('results.matchResults')}</Text>

                {/* 🏷️ TABLE HEADER */}
                <View style={styles.tableHeader}>
                    <Text style={[styles.th, {flex:2}]}>{t('results.playerCol')}</Text>
                    <Text style={[styles.th, {width:50, textAlign:'center'}]}>{t('results.scoreCol')}</Text>
                    {isOnline && (
                    <Text style={[styles.th, {width:60, textAlign:'right'}]}>{t('results.rankCol')}</Text>
                    )}
                </View>

                {/* 👥 PLAYER LIST */}
                {calculatedPlayers.map((p, index) => {
                    const isWinner = index === 0;

                    const changeText = p.rankChange > 0 ? `+${p.rankChange}` : `${p.rankChange}`;
                    const changeColor = p.rankChange > 0 ? '#4CD964' : (p.rankChange < 0 ? '#FF6B6B' : '#999');

                    return (
                        <View key={p.id || index} style={[styles.tableRow, isWinner && styles.winnerRow]}>
                            <View style={{flex:2, flexDirection:'row', alignItems:'center'}}>
                                <Text style={styles.rankPos}>{index + 1}.</Text>
                                <View>
                                    <Text style={[styles.playerName, isWinner && {color:'#333'}]}>{p.name}</Text>
                                    {/* Show Rank below name only if Online */}
                                    {isOnline && (
                                        <Text style={styles.playerRankSub}>🏆 {p.rank || 500}</Text>
                                    )}
                                </View>
                            </View>
                            
                            <Text style={[styles.scoreVal, isWinner && {color:'#333'}]}>{p.score}</Text>
                            
                            {/* Show Rank Change only if Online */}
                            {isOnline && (
                            <View style={{width:60, alignItems:'flex-end'}}>
                                <Text style={[styles.rankChangeVal, {color: changeColor}]}>{changeText}</Text>
                            </View>
                            )}
                        </View>
                    );
                })}
                
            {/* DRAW MESSAGE */}
            {isTie && (
                <View style={styles.drawBadge}>
                    <Text style={styles.drawBadgeText}>
                            {isOnline
                              ? t('results.stalemateOnline', { points: getRankChange(gameMode, { isWinner: false, isPartOfTie: true }) })
                              : t('results.drawBadge')}
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
  resultsCard: {
      backgroundColor: 'white', width: '100%', maxWidth: 350, borderRadius: 20, padding: 20, marginBottom: 30,
      shadowColor: '#000', shadowOpacity: 0.2, elevation: 5
  },
  cardHeader: { fontFamily: 'TitanOne_400Regular', fontSize: 24, textAlign: 'center', marginBottom: 20, color: '#333' },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#eee', paddingBottom: 10, marginBottom: 10 },
  th: { fontSize: 12, fontWeight: 'bold', color: '#999' },
  
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#f0f0f0' },
  winnerRow: { backgroundColor: '#F0FFF4', marginHorizontal: -20, paddingHorizontal: 20, borderLeftWidth:4, borderLeftColor:'#4CD964' },

  rankPos: { fontSize: 16, fontWeight: '900', color: '#ccc', width: 30 },
  playerName: { fontSize: 16, fontWeight: 'bold', color: '#555' },
  playerRankSub: { fontSize: 10, color: '#999', fontWeight: 'bold', marginTop: 2 },
  scoreVal: { width: 50, textAlign: 'center', fontSize: 18, fontWeight: '900', color: '#555' },
  rankChangeVal: { fontSize: 16, fontWeight: '900' },

  drawBadge: { marginTop: 20, backgroundColor: '#E2E8F0', padding: 10, borderRadius: 10, alignItems:'center', width:'100%' },
  drawBadgeText: { color: '#4A5568', fontWeight: '900', fontSize: 16 },
});
