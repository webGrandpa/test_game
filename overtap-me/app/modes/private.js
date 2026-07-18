import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard,
} from "react-native";
import { useRouter } from "expo-router";
import ScreenWrapper from "../../components/ScreenWrapper";
import CartoonButton from "../../components/CartoonButton";
import RoomService from "../../services/RoomService";
import ModeLoader from "../../components/ModeLoader";
import { useAlert } from "../../context/AlertContext";
import { raceWithTimeout } from "../../utils/promiseUtils";
import SplitOption from "./ui/SplitOption";
import ModeCard from "./ui/ModeCard";
import BackToMenuButton from "../../components/BackToMenuButton";
import { TIMINGS } from "../../constants/theme";
import { t } from "../../utils/i18n";

// 🖼️ ICONS
const MODE_ICONS = {
  duel: require("../../assets/images/modes/mode_private_duel.png"),
  party: require("../../assets/images/modes/mode_party.png"),
  bill_split: require("../../assets/images/modes/mode_bill.png"),
};

export default function PrivateModeScreen() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [selectedMode, setSelectedMode] = useState("duel");
  const [billAmount, setBillAmount] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [selectedSplit, setSelectedSplit] = useState("standard"); // 'standard', 'winner_free', 'loser_all'
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (isCreating) return;
    Keyboard.dismiss();

    if (
      selectedMode === "bill_split" &&
      (!billAmount || parseFloat(billAmount) <= 0)
    ) {
      showAlert(t('modes.missingAmount'), t('modes.missingAmountMsg'));
      return;
    }

    // Default Logic if user types nothing
    let finalNote = customInput;
    if (!finalNote) {
      if (selectedMode === "duel") finalNote = t('modes.defaultStake');
      if (selectedMode === "party") finalNote = t('modes.defaultTitle');
    }

    setIsCreating(true);
    const createId = ++createIdRef.current;

    const createPromise = RoomService.createRoom(
      selectedMode,
      billAmount,
      finalNote,
      selectedSplit
    );

    try {
      // ⏳ ცუდ ინტერნეტზე უსასრულოდ რომ არ დაეკიდოს
      const roomId = await raceWithTimeout(createPromise, TIMINGS.NETWORK_TIMEOUT_MS, "CREATE_TIMEOUT");

      if (createIdRef.current !== createId) {
        // შექმნა გაუქმდა — ცარიელი ოთახი გავწმინდოთ
        if (roomId) RoomService.deleteRoomIfEmpty(roomId);
        return;
      }
      router.replace(`/lobby/${roomId}`);
    } catch (error) {
      createPromise.then((roomId) => roomId && RoomService.deleteRoomIfEmpty(roomId)).catch(() => {});
      if (createIdRef.current !== createId) return;
      setIsCreating(false);
      showAlert(
        t('common.error'),
        error.message === "CREATE_TIMEOUT"
          ? t('common.connectionSlow')
          : t('modes.createFailed')
      );
    }
  };

  // 🛡️ შექმნის იდენტიფიკატორი: Cancel/timeout-ის შემდეგ დაგვიანებული შედეგი იგნორირდება
  const createIdRef = useRef(0);

  const handleCancelCreate = () => {
    createIdRef.current += 1;
    setIsCreating(false);
  };

  // 🔄 DYNAMIC TEXT LOGIC
  const isDuel = selectedMode === "duel";
  const isParty = selectedMode === "party";

  const activeHints = isDuel ? t('modes.duelHints') : t('modes.partyHints');

  // Dynamic Label & Placeholder
  const inputLabel = isDuel ? t('modes.stakeLabel') : t('modes.titleLabel');
  const inputPlaceholder = isDuel ? t('modes.stakePlaceholder') : t('modes.titlePlaceholder');

  return (
    <ScreenWrapper variant="home">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.headerTitle}>{t('modes.privateTitle')}</Text>

          {/* 1. MODE SELECTION */}
          <View style={styles.glassContainer}>
            <View style={styles.grid}>
              <ModeCard
                mode="duel"
                title={t('modes.duel')}
                icon={MODE_ICONS.duel}
                subtitle={t('modes.duelSub')}
                selectedMode={selectedMode}
                onSelect={setSelectedMode}
              />
              <ModeCard
                mode="party"
                title={t('modes.party')}
                icon={MODE_ICONS.party}
                subtitle={t('modes.partySub')}
                selectedMode={selectedMode}
                onSelect={setSelectedMode}
              />
            </View>
            <View style={{ marginTop: 8 }}>
              <ModeCard
                mode="bill_split"
                title={t('modes.billSplit')}
                icon={MODE_ICONS.bill_split}
                subtitle={t('modes.billSplitSub')}
                selectedMode={selectedMode}
                onSelect={setSelectedMode}
              />
            </View>
          </View>

          {/* 2. DYNAMIC INPUT (Duel or Party) */}
          {(isDuel || isParty) && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>{inputLabel}</Text>

              <TextInput
                style={styles.textInput}
                placeholder={inputPlaceholder}
                placeholderTextColor="#999"
                value={customInput}
                onChangeText={setCustomInput}
              />

              {/* Horizontal Hints */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipsRow}
              >
                {activeHints.map((hint, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.chip}
                    onPress={() => setCustomInput(hint)}
                  >
                    <Text style={styles.chipText}>{hint}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 3. MONEY INPUT (Bill Split Only) */}
          {selectedMode === "bill_split" && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>{t('modes.totalAmount')}</Text>
              <TextInput
                style={styles.moneyInput}
                placeholder="0.00"
                placeholderTextColor="#ccc"
                keyboardType="numeric"
                value={billAmount}
                onChangeText={setBillAmount}
                accessibilityLabel={t('modes.totalAmount')}
              />

              <Text style={[styles.inputLabel, { marginTop: 20 }]}>
                {t('modes.splitMethod')}
              </Text>
              <View style={styles.splitRow}>
                <SplitOption
                  id="standard"
                  title={t('modes.splitRegular')}
                  desc={t('modes.splitRegularDesc')}
                  selected={selectedSplit}
                  onSelect={setSelectedSplit}
                />
                <SplitOption
                  id="winner_free"
                  title={t('modes.splitWinnerFree')}
                  desc={t('modes.splitWinnerFreeDesc')}
                  selected={selectedSplit}
                  onSelect={setSelectedSplit}
                />
                <SplitOption
                  id="loser_all"
                  title={t('modes.splitLoserAll')}
                  desc={t('modes.splitLoserAllDesc')}
                  selected={selectedSplit}
                  onSelect={setSelectedSplit}
                />
              </View>
            </View>
          )}

          {/* 4. FOOTER ACTIONS */}
          <View style={styles.footer}>
            <CartoonButton
              title={isCreating ? t('modes.creatingBtn') : t('modes.createButton')}
              onPress={handleCreate}
              style={{ opacity: isCreating ? 0.7 : 1 }}
            />

            <BackToMenuButton />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ModeLoader
        visible={isCreating}
        mode={selectedMode}
        message={t('modes.creatingRoom')}
        onCancel={handleCancelCreate}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 15, paddingBottom: 30 },
  headerTitle: {
    fontFamily: "TitanOne_400Regular",
    fontSize: 32,
    color: "white",
    textAlign: "center",
    marginBottom: 15,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  glassContainer: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 24,
    padding: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  grid: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  inputContainer: { marginBottom: 15, alignItems: "center" },
  inputLabel: {
    fontFamily: "TitanOne_400Regular",
    color: "white",
    fontSize: 16,
    marginBottom: 8,
    textShadowColor: "black",
    textShadowRadius: 2,
  },
  textInput: {
    backgroundColor: "white",
    width: "100%",
    height: 55,
    borderRadius: 27.5,
    paddingHorizontal: 25,
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
  },
  moneyInput: {
    backgroundColor: "white",
    width: 200,
    height: 70,
    borderRadius: 35,
    textAlign: "center",
    fontSize: 32,
    fontWeight: "900",
    color: "#4FACFE",
    borderWidth: 4,
    borderColor: "#4FACFE",
    fontFamily: "TitanOne_400Regular",
  },
  chipsRow: { marginTop: 12, height: 40 },
  chip: {
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  chipText: { color: "white", fontWeight: "bold", fontSize: 13 },

  splitRow: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
    paddingHorizontal: 10,
  },
  footer: { marginTop: 5, width: "100%", alignItems: "center" },
});
