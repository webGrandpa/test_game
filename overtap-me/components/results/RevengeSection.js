import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import CartoonButton from '../CartoonButton';

export default function RevengeSection({ 
    rematchStatus, 
    rematchRequesterId, 
    currentUserId, 
    isWinner, 
    onRequest, 
    onAccept, 
    onDecline 
}) {
    
    // 1. If NO rematch activity yet
    if (rematchStatus !== 'requested') {
        // Only LOSER (or non-winner) can start revenge
        if (!isWinner) {
            return (
                <View style={styles.container}>
                    <CartoonButton 
                        title="⚔️ REVENGE" 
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

    // A. I am the Requester -> Show Waiting
    if (isMeRequester) {
        return (
            <View style={styles.card}>
                <ActivityIndicator color="white" />
                <Text style={styles.text}>Waiting for opponent...</Text>
            </View>
        );
    }

    // B. I am the Recipient (Opponent) -> Show Challenge
    return (
        <View style={styles.card}>
            <Text style={styles.title}>⚔️ CHALLENGE!</Text>
            <Text style={styles.text}>Opponent wants REVENGE!</Text> 
            <View style={styles.btnGroup}>
                <CartoonButton title="ACCEPT" variant="success" onPress={onAccept} style={styles.halfBtn} />
                <CartoonButton title="DECLINE" variant="danger" onPress={onDecline} style={styles.halfBtn} />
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
    halfBtn: { flex: 1, marginHorizontal: 5 }
});
