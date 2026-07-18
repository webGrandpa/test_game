import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import ScreenTitle from '../components/ScreenTitle';
import RankService from '../services/RankService';
import { UserService } from '../services/UserService';
import { COLORS } from '../constants/theme';
import { t } from '../utils/i18n';
import { useRouter } from 'expo-router';

// 🥇🥈🥉 პოდიუმის ფერები
const MEDAL_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32'];

export default function LeaderboardScreen() {
    const router = useRouter();
    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [myId, setMyId] = useState(null);
    const [myRank, setMyRank] = useState(null);

    async function loadLeaderboard() {
        try {
            // ⚡ სია id-ზე არ არის დამოკიდებული — პარალელურად მიდის
            const dataPromise = RankService.getGlobalLeaderboard();
            const id = await UserService.getUserId();
            setMyId(id);

            const data = await dataPromise;
            setPlayers(data);

            // 🏆 საკუთარი ქულა: top-100-ში ვართ? სიიდანვე; თუ არა — მხოლოდ რეალური DB-ჩანაწერი
            const myRow = data.find(p => p.id === id);
            setMyRank(myRow ? (myRow.rank ?? null) : await RankService.getRankIfExists(id));
        } catch (error) {
            console.warn('Leaderboard load failed:', error);
        }
        setLoading(false);
        setRefreshing(false);
    }


    useEffect(() => {
        loadLeaderboard();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        loadLeaderboard();
    };

    const isInTop100 = players.some(p => p.id === myId);

    const renderItem = ({ item, index }) => {
        const rankPos = index + 1;
        const isMe = item.id === myId;
        const isPodium = rankPos <= 3;
        const medalColor = MEDAL_COLORS[rankPos - 1] || '#E0E0E0';

        return (
            <View style={[styles.row, isMe && styles.myRow, isPodium && styles.podiumRow]}>
                <View style={[styles.rankBadge, { backgroundColor: medalColor }]}>
                    <Text style={[styles.rankText, isPodium && { color: COLORS.white }]}>#{rankPos}</Text>
                </View>

                <View style={styles.info}>
                    <Text style={[styles.name, isMe && styles.myName]} numberOfLines={1}>
                        {item.name} {isMe && t('lobby.youTag')}
                    </Text>
                    <Text style={styles.score}>🏆 {item.rank || 0}</Text>
                </View>
            </View>
        );
    };

    return (
        <ScreenWrapper variant="home" style={styles.container}>
            <View style={styles.header}>
                <ScreenTitle color={COLORS.gold}>{t('leaderboard.title')}</ScreenTitle>
                <Text style={styles.subTitle}>{t('leaderboard.subtitle')}</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={COLORS.white} style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={players}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.white} />
                    }
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>{t('leaderboard.empty')}</Text>
                    }
                    ListFooterComponent={
                        // 🙋 top-100-ს მიღმა საკუთარი ქულა ცალკე რიგად
                        !isInTop100 && myRank !== null ? (
                            <View style={[styles.row, styles.myRow]}>
                                <View style={[styles.rankBadge, { backgroundColor: COLORS.linkBlue }]}>
                                    <Text style={[styles.rankText, { color: COLORS.white }]}>—</Text>
                                </View>
                                <View style={styles.info}>
                                    <Text style={[styles.name, styles.myName]} numberOfLines={1}>{t('common.you')}</Text>
                                    <Text style={styles.score}>🏆 {myRank}</Text>
                                </View>
                            </View>
                        ) : null
                    }
                />
            )}

            <View style={styles.footer}>
                <CartoonButton title={t('common.back')} onPress={() => router.back()} style={{ width: 200 }} />
            </View>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { alignItems: 'center', marginTop: 20, marginBottom: 10 },
    subTitle: { color: COLORS.white, fontWeight: 'bold', fontSize: 14, opacity: 0.8 },

    listContent: { padding: 20, paddingBottom: 100 },

    row: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
        marginBottom: 10, padding: 15, borderRadius: 15,
        shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, elevation: 2
    },
    podiumRow: { borderWidth: 2, borderColor: COLORS.gold },
    myRow: { backgroundColor: '#E3F2FD', borderWidth: 2, borderColor: COLORS.linkBlue },

    rankBadge: {
        width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 15
    },
    rankText: { fontWeight: '900', fontSize: 16, color: COLORS.textSoft },

    info: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    name: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, flex: 1, marginRight: 10 },
    myName: { color: COLORS.linkBlue },
    score: { fontSize: 18, fontWeight: '900', color: COLORS.gold, textShadowColor: 'black', textShadowRadius: 1 },

    emptyText: { color: COLORS.white, textAlign: 'center', marginTop: 50, fontSize: 18 },
    footer: { position: 'absolute', bottom: 20, width: '100%', alignItems: 'center' }
});
