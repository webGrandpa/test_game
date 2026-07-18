import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import CartoonButton from '../CartoonButton';
import { t } from '../../utils/i18n';

export default function RevengeSection({
    rematchStatus,
    rematchRequesterId,
    currentUserId,
    isWinner,
    opponentLeft,
    onRequest,
    onAccept,
    onDecline,
    onCancel
}) {

    // 🚪 მოწინააღმდეგე წავიდა — რევანში აღარ შედგება
    if (opponentLeft) {
        return (
            <View style={styles.card}>
                <Text style={styles.text}>{t('results.opponentLeft')}</Text>
            </View>
        );
    }

    // 🙅 მოწინააღმდეგემ უარყო ჩვენი მოთხოვნა — ვაცნობოთ მომთხოვნელს
    // (აქამდე უბრალოდ REVENGE ღილაკი უბრუნდებოდა უხმოდ)
    if (rematchStatus === 'declined' && rematchRequesterId === currentUserId) {
        return (
            <View style={styles.card}>
                <Text style={styles.text}>{t('results.opponentDeclined')}</Text>
            </View>
        );
    }

    // 1. If NO rematch activity yet
    if (rematchStatus !== 'requested') {
        // Only LOSER (or non-winner) can start revenge
        if (!isWinner) {
            return (
                <View style={styles.container}>
                    <CartoonButton
                        title={t('results.revenge')}
                        variant="primary"
                        onPress={onRequest}
                        style={styles.fullBtn}
                    />
                </View>
            );
        }
        return null; // Winner doesn't see button
    }

    // 2. If Rematch IS Requested
    const isMeRequester = rematchRequesterId === currentUserId;

    // A. I am the Requester -> Show Waiting (+ Cancel, რომ ლოდინში არ გავიჭედოთ)
    if (isMeRequester) {
        return (
            <View style={styles.card}>
                <ActivityIndicator color="white" />
                <Text style={styles.text}>{t('results.waitingOpponent')}</Text>
                <TouchableOpacity onPress={onCancel}>
                    <Text style={styles.cancelText}>{t('results.cancelRequest')}</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // B. I am the Recipient (Opponent) -> Show Challenge
    return (
        <View style={styles.card}>
            <Text style={styles.title}>{t('results.challenge')}</Text>
            <Text style={styles.text}>{t('results.wantsRevenge')}</Text>
            <View style={styles.btnGroup}>
                <CartoonButton title={t('results.accept')} variant="success" onPress={onAccept} style={styles.halfBtn} />
                <CartoonButton title={t('results.decline')} variant="danger" onPress={onDecline} style={styles.halfBtn} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { width: '100%', alignItems: 'center', marginTop: 10 },
    card: {
        backgroundColor: 'rgba(0,0,0,0.8)', padding: 15, borderRadius: 15, width: '90%',
        alignItems: 'center', borderWidth: 2, borderColor: '#FF3B30', marginBottom: 20
    },
    title: { fontFamily: 'TitanOne_400Regular', color: '#FF3B30', fontSize: 22, marginBottom: 5 },
    text: { color: 'white', fontSize: 16, marginBottom: 15, fontWeight: 'bold' },
    btnGroup: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
    fullBtn: { width: '90%', marginBottom: 10 },
    halfBtn: { flex: 1, marginHorizontal: 5 },
    cancelText: { color: 'rgba(255,255,255,0.7)', fontWeight: 'bold', fontSize: 14, textDecorationLine: 'underline', paddingVertical: 4 }
});
