import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Image, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonIcon from '../components/CartoonIcon';
import ScreenTitle from '../components/ScreenTitle';
import { UserService } from '../services/UserService';
import { useAlert } from '../context/AlertContext';
import { COLORS, FONTS } from '../constants/theme';
import { t } from '../utils/i18n';
import { useRouter } from 'expo-router';

// 🖼️ ICON MAPPING
const STAT_ICONS = {
  best:  require('../assets/images/stats/icon_best.png'),
  avg:   require('../assets/images/stats/icon_avg.png'),
  wins:  require('../assets/images/stats/icon_wins.png'),
  games: require('../assets/images/stats/icon_games.png'),
};

const NAME_MAX_LENGTH = 12;

export default function ProfileScreen() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [profile, setProfile] = useState(null);
  const [newName, setNewName] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    const data = await UserService.getProfile();
    if (data) {
      setProfile(data);
      setNewName(data.name);
    }
  }

  const handleSaveName = async () => {
    if (newName.trim().length > 0) {
      await UserService.updateName(newName.trim());
      setIsEditing(false);
      loadProfile();
    } else {
      showAlert(t('profile.nameEmpty'), t('profile.nameEmptyMsg'));
    }
  };

  if (!profile) return null;

  return (
    <ScreenWrapper style={styles.container} variant="home">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          <ScreenTitle size={40} style={styles.pageTitle}>{t('profile.title')}</ScreenTitle>

          {/* 1. PLAYER CARD */}
          <View style={styles.playerCard}>
            <View style={styles.avatarContainer}>
              <CartoonIcon
                text={profile.name.charAt(0)}
                size={70}
                color={COLORS.blue}
              />
            </View>

            <View style={styles.nameContainer}>
              <Text style={styles.label}>{t('profile.playerName')}</Text>

              {isEditing ? (
                <View style={styles.editRow}>
                  <TextInput
                    style={styles.input}
                    value={newName}
                    onChangeText={setNewName}
                    autoFocus
                    maxLength={NAME_MAX_LENGTH}
                    accessibilityLabel={t('profile.namePlaceholder')}
                  />
                  <TouchableOpacity
                    onPress={handleSaveName}
                    style={styles.smallIconBtn}
                    accessibilityRole="button"
                    accessibilityLabel={t('profile.save')}
                  >
                    <Ionicons name="checkmark-circle" size={32} color={COLORS.green} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.displayRow}>
                  <Text style={styles.nameText} numberOfLines={1}>
                    {profile.name}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setIsEditing(true)}
                    style={styles.smallIconBtn}
                    accessibilityRole="button"
                    accessibilityLabel={t('profile.a11yEditName')}
                  >
                    <Ionicons name="pencil-sharp" size={24} color={COLORS.textFaint} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 2. STATS COLUMN */}
          <View style={styles.statsHeader}>
            <Text style={styles.sectionTitle}>{t('profile.careerStats')}</Text>
            <View style={styles.line} />
          </View>

          <View style={styles.columnContainer}>
            <StatRow title={t('profile.globalRank')} value={profile.rank ?? 500} icon={STAT_ICONS.avg} color={COLORS.blue} />
            <StatRow title={t('profile.bestScore')} value={profile.bestScore || 0} icon={STAT_ICONS.best} color={COLORS.gold} />
            <StatRow title={t('profile.wins')} value={profile.wins || 0} icon={STAT_ICONS.wins} color={COLORS.green} />
            <StatRow title={t('profile.gamesPlayed')} value={profile.gamesPlayed || 0} icon={STAT_ICONS.games} color={COLORS.red} />
          </View>

          {/* 3. BACK */}
          <TouchableOpacity
            onPress={() => router.replace('/')}
            style={styles.simpleBackBtn}
            accessibilityRole="button"
            accessibilityLabel={t('common.backToMenu')}
          >
            <Text style={styles.simpleBackText}>{t('common.backToMenu')}</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

// 🧱 ROW COMPONENT
function StatRow({ title, value, icon, color }) {
  return (
    <View style={styles.statRow}>
      <View style={styles.statRowLeft}>
        <View style={[styles.iconBadge, { backgroundColor: color }]}>
          <Image source={icon} style={styles.rowIcon} resizeMode="contain" />
        </View>
        <Text style={styles.rowTitle}>{title}</Text>
      </View>
      <Text style={[styles.rowValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 50 },

  pageTitle: { marginBottom: 20 },

  // Player Card
  playerCard: { backgroundColor: 'rgba(255,255,255,0.95)', padding: 15, borderRadius: 25, marginBottom: 20, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, elevation: 5 },
  avatarContainer: { marginRight: 15 },
  nameContainer: { flex: 1, justifyContent: 'center' },
  label: { color: COLORS.textMuted, fontWeight: 'bold', marginBottom: 4, fontSize: 10, letterSpacing: 1 },
  displayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 40 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40 },
  nameText: { flex: 1, fontFamily: FONTS.title, fontSize: 24, color: COLORS.text, marginRight: 10 },
  input: { flex: 1, backgroundColor: COLORS.divider, borderRadius: 8, height: 40, paddingHorizontal: 10, fontSize: 18, fontWeight: 'bold', color: COLORS.text },
  smallIconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.badgeBg, borderRadius: 20 },

  // Stats
  statsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontFamily: FONTS.title, color: COLORS.white, fontSize: 20, marginRight: 10 },
  line: { flex: 1, height: 2, backgroundColor: COLORS.whiteFaint, borderRadius: 1 },
  columnContainer: { gap: 12 },

  // Row Styles
  statRow: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, elevation: 3,
    height: 72,
  },
  statRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  iconBadge: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  rowIcon: { width: 95, height: 95 },
  rowTitle: { fontFamily: FONTS.title, fontSize: 14, color: COLORS.textMuted, letterSpacing: 0.5 },
  rowValue: { fontFamily: FONTS.title, fontSize: 28 },

  // Simple Back Button
  simpleBackBtn: {
    marginTop: 30,
    alignSelf: 'center',
    padding: 10,
  },
  simpleBackText: {
    fontFamily: FONTS.title,
    color: 'rgba(95, 93, 93, 0.8)',
    fontSize: 14,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
});
