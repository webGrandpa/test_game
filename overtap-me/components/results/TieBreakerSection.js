import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import CartoonButton from '../CartoonButton';

export default function TieBreakerSection({ onRematch, onGiveUp }) {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>STALEMATE DETECTED!</Text>
            <Text style={styles.sub}>You cannot leave until a winner is decided!</Text>
            
            <View style={styles.btnGroup}>
                <CartoonButton 
                    title="REMATCH" 
                    onPress={onRematch} 
                    variant="success"
                    style={styles.halfBtn}
                />
                <CartoonButton 
                    title="GIVE UP" 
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
