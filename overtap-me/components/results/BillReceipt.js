import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { t } from '../../utils/i18n';

export default function BillReceipt({ calculatedPlayers, totalBill }) {
    return (
        <View style={styles.receiptCard}>
            <View style={styles.receiptHoles}>
               {[1,2,3,4,5,6].map(i => <View key={i} style={styles.hole} />)}
            </View>

            <Text style={styles.receiptHeader}>{t('results.dinnerBill')}</Text>
            <Text style={styles.receiptDate}>{new Date().toLocaleDateString()}</Text>
            
            <View style={styles.dashedLine} />

            {/* HEADER ROW */}
            <View style={styles.headerRow}>
                <Text style={styles.thLeft}>{t('results.playerCol')}</Text>
                <Text style={styles.thCenter}>{t('results.tapsCol')}</Text>
                <Text style={styles.thRight}>{t('results.paysCol')}</Text>
            </View>

            {/* PLAYER LIST */}
            {calculatedPlayers.map((p, index) => {
              const isWinner = index === 0;
              return (
                <View key={p.id || index} style={styles.receiptRow}>
                  <View style={{flex: 1}}>
                    <Text style={[styles.itemText, isWinner && styles.winnerTextRow]}>
                       {p.name} {isWinner && "👑"}
                    </Text>
                  </View>
                  
                  <View style={{width: 60, alignItems:'center'}}>
                    <Text style={styles.scoreText}>{p.score}</Text>
                  </View>

                  <View style={{width: 80, alignItems:'flex-end'}}>
                    <Text style={[styles.priceText, isWinner && styles.winnerPrice]}>
                        ${p.payAmount}
                    </Text>
                  </View>
                </View>
              );
            })}

            <View style={styles.dashedLine} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{t('results.total')}</Text>
              <Text style={styles.totalValue}>${totalBill}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
  receiptCard: {
    backgroundColor: '#fff', width: '100%', maxWidth: 350, padding: 20, paddingTop: 40, 
    borderRadius: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, elevation: 10, marginBottom: 30
  },
  receiptHoles: {
    position: 'absolute', top: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly'
  },
  hole: { width: 15, height: 15, borderRadius: 8, backgroundColor: '#333' },
  receiptHeader: {
    fontFamily: 'TitanOne_400Regular', fontSize: 28, color: '#333', textAlign: 'center', marginBottom: 5
  },
  receiptDate: { textAlign: 'center', color: '#888', marginBottom: 15, fontSize: 12 },
  dashedLine: {
    height: 1, borderWidth: 1, borderColor: '#ccc', borderStyle: 'dashed', borderRadius: 1, marginVertical: 15
  },
  headerRow: {
      flexDirection:'row', justifyContent:'space-between', marginBottom:10, paddingBottom:5, borderBottomWidth:1, borderColor:'#eee'
  },
  thLeft: {color:'#999', fontSize:12, fontWeight:'bold'},
  thCenter: {color:'#999', fontSize:12, fontWeight:'bold'},
  thRight: {color:'#999', fontSize:12, fontWeight:'bold'},

  receiptRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  itemText: { fontSize: 16, color: '#333', fontWeight: 'bold' },
  scoreText: { fontSize: 14, color: '#888', fontWeight: 'bold' },
  priceText: { fontSize: 18, color: '#FF6B6B', fontWeight: '900' }, 

  winnerTextRow: { color: '#4CD964' }, 
  winnerPrice: { color: '#4CD964' }, 

  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 20, fontWeight: '900', color: '#333' },
  totalValue: { fontSize: 32, fontWeight: '900', color: '#333' }, 
});
