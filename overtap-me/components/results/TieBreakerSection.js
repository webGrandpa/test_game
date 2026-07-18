import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import CartoonButton from '../CartoonButton';
import { t } from '../../utils/i18n';

export default function TieBreakerSection({ onRematch, onGiveUp }) {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('results.stalemateTitle')}</Text>
            <Text style={styles.sub}>{t('results.stalemateSub')}</Text>

            <View style={styles.btnGroup}>
                <CartoonButton
                    title={t('results.rematch')}
                    onPress={onRematch}
                    variant="success"
                    style={styles.halfBtn}
                />
                <CartoonButton
                    title={t('results.giveUp')}
                    onPress={onGiveUp}
                    variant="danger"
                    style={styles.halfBtn}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { 
        width: '100%', backgroundColor: 'rgba(0,0,0,0.5)', padding: 20, borderRadius: 20, 
        alignItems: 'center', marginTop: 10, borderWidth: 2, borderColor: '#FFD700',
    },
    title: { fontFamily: 'TitanOne_400Regular', color: '#FFD700', fontSize: 24, marginBottom: 5 },
    sub: { color: 'white', fontSize: 14, marginBottom: 20, textAlign: 'center' },
    btnGroup: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
    halfBtn: { flex: 1, marginHorizontal: 5 }
});
