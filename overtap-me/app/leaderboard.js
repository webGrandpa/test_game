import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import RankService from '../services/RankService';
import { UserService } from '../services/UserService';

export default function LeaderboardScreen() {
    const router = useRouter();
    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [myId, setMyId] = useState(null);

    useEffect(() => {
        loadLeaderboard();
    }, []);

    const loadLeaderboard = async () => {
        const id = await UserService.getUserId();
        setMyId(id);

        const data = await RankService.getGlobalLeaderboard();
        setPlayers(data);
        setLoading(false);
    };

    const renderItem = ({ item, index }) => {
        const rankPos = index + 1;
        const isMe = item.id === myId;
        
        // 🥇🥈🥉 Medal Colors
        let medalColor = '#E0E0E0'; // Default Gray
        if (rankPos === 1) medalColor = '#FFD700'; // Gold
        if (rankPos === 2) medalColor = '#C0C0C0'; // Silver
        if (rankPos === 3) medalColor = '#CD7F32'; // Bronze
        
        const isPodium = rankPos <= 3;

        return (
            <View style={[styles.row, isMe && styles.myRow, isPodium && styles.podiumRow]}>
                
                {/* POSITION */}
                <View style={[styles.rankBadge, {backgroundColor: medalColor}]}>
                    <Text style={[styles.rankText, isPodium && {color:'white'}]}>#{rankPos}</Text>
                </View>

                {/* NAME & RANK */}
                <View style={styles.info}>
                    <Text style={[styles.name, isMe && styles.myName]} numberOfLines={1}>
                        {item.name} {isMe && "(YOU)"}
                    </Text>
                    <Text style={styles.score}>🏆 {item.rank || 0}</Text>
                </View>

            </View>
        );
    };

    return (
        <ScreenWrapper variant="home" style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>GLOBAL RANK</Text>
                <Text style={styles.subTitle}>Top 100 Players</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="white" style={{marginTop: 50}} />
            ) : (
                <FlatList
                    data={players}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>No players yet. Be the first!</Text>
                    }
                />
            )}

            <View style={styles.footer}>
                <CartoonButton title="BACK" onPress={() => router.back()} style={{width: 200}} />
            </View>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { alignItems: 'center', marginTop: 20, marginBottom: 10 },
    title: { fontFamily: 'TitanOne_400Regular', fontSize: 36, color: '#FFD700', textShadowColor: 'black', textShadowRadius: 5 },
    subTitle: { color: 'white', fontWeight: 'bold', fontSize: 14, opacity: 0.8 },
    
    listContent: { padding: 20, paddingBottom: 100 },
    
    row: { 
        flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', 
        marginBottom: 10, padding: 15, borderRadius: 15,
        shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, elevation: 2
    },
    podiumRow: { borderWidth: 2, borderColor: '#FFD700' }, // Gold border for top 3
    myRow: { backgroundColor: '#E3F2FD', borderWidth: 2, borderColor: '#2196F3' }, // Blue Highlight for ME

    rankBadge: { 
        width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 15
    },
    rankText: { fontWeight: '900', fontSize: 16, color: '#555' },
    
    info: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    name: { fontSize: 18, fontWeight: 'bold', color: '#333', flex: 1, marginRight: 10 },
    myName: { color: '#2196F3' },
    score: { fontSize: 18, fontWeight: '900', color: '#FFD700', textShadowColor: 'black', textShadowRadius: 1 },

    emptyText: { color: 'white', textAlign: 'center', marginTop: 50, fontSize: 18 },
    footer: { position: 'absolute', bottom: 20, width: '100%', alignItems: 'center' }
});
