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
  Image,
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

// 🖼️ ICONS
const MODE_ICONS = {
  duel: require("../../assets/images/modes/mode_private_duel.png"),
  party: require("../../assets/images/modes/mode_party.png"),
  bill_split: require("../../assets/images/modes/mode_bill.png"),
};

// 💡 NEW HINTS CONFIGURATION
const DUEL_HINTS = [
  "Buy Dinner 🍔",
  "Wash Dishes 🍽️",
  "Pay for Coffee ☕",
  "20 Pushups 💪",
  "Clean Room 🧹",
];

const PARTY_HINTS = [
  "Vibro Hand 🫨",
  "Party King 👑",
  "Overclicker 🤖",
  "Fastest Finger 👆",
  "Speed Demon 😈",
];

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
      showAlert("Missing Amount", "Please enter the total bill amount.");
      return;
    }

    // Default Logic if user types nothing
    let finalNote = customInput;
    if (!finalNote) {
      if (selectedMode === "duel") finalNote = "Bragging Rights";
      if (selectedMode === "party") finalNote = "The Champion";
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
      const roomId = await raceWithTimeout(createPromise, 15000, "CREATE_TIMEOUT");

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
        "Error",
        error.message === "CREATE_TIMEOUT"
          ? "Connection is slow. Check your internet and try again."
          : "Could not create room."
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

  const activeHints = isDuel ? DUEL_HINTS : PARTY_HINTS;

  // Dynamic Label & Placeholder
  const inputLabel = isDuel ? "WHAT IS THE STAKE?" : "WINNER'S TITLE";
  const inputPlaceholder = isDuel
    ? "e.g. Loser buys dinner..."
    : "e.g. The Tap King";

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
          <Text style={styles.headerTitle}>PRIVATE ROOM</Text>

          {/* 1. MODE SELECTION */}
          <View style={styles.glassContainer}>
            <View style={styles.grid}>
              <ModeCard
                mode="duel"
                title="DUEL"
                icon={MODE_ICONS.duel}
                subtitle="Private 1v1"
                selectedMode={selectedMode}
                onSelect={setSelectedMode}
              />
              <ModeCard
                mode="party"
                title="PARTY"
                icon={MODE_ICONS.party}
                subtitle="Group Fun"
                selectedMode={selectedMode}
                onSelect={setSelectedMode}
              />
            </View>
            <View style={{ marginTop: 8 }}>
              <ModeCard
                mode="bill_split"
                title="BILL SPLIT"
                icon={MODE_ICONS.bill_split}
                subtitle="Loser Pays"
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
              <Text style={styles.inputLabel}>TOTAL AMOUNT ($)</Text>
              <TextInput
                style={styles.moneyInput}
                placeholder="0.00"
                placeholderTextColor="#ccc"
                keyboardType="numeric"
                value={billAmount}
                onChangeText={setBillAmount}
              />

              <Text style={[styles.inputLabel, { marginTop: 20 }]}>
                SPLIT METHOD
              </Text>
              <View style={styles.splitRow}>
                <SplitOption
                  id="standard"
                  title="Regular"
                  desc="More Taps = Less Pay"
                  selected={selectedSplit}
                  onSelect={setSelectedSplit}
                />
                <SplitOption
                  id="winner_free"
                  title="Winner Free"
                  desc="1st Place Pays $0"
                  selected={selectedSplit}
                  onSelect={setSelectedSplit}
                />
                <SplitOption
                  id="loser_all"
                  title="Loser Pays"
                  desc="Last Place Pays All"
                  selected={selectedSplit}
                  onSelect={setSelectedSplit}
                />
              </View>
            </View>
          )}

          {/* 4. FOOTER ACTIONS */}
          <View style={styles.footer}>
            <CartoonButton
              title={isCreating ? "CREATING..." : "CREATE ROOM"}
              onPress={handleCreate}
              style={{ opacity: isCreating ? 0.7 : 1 }}
            />

            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>BACK TO MENU</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ModeLoader
        visible={isCreating}
        mode={selectedMode}
        message="CREATING ROOM"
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
  backButton: { marginTop: 20, padding: 10 },
  backButtonText: {
    fontWeight: "bold",
    fontSize: 14,
    letterSpacing: 1,
    textDecorationLine: "underline",
    top: -20,
    color: "rgba(88, 87, 87, 0.80)"
  },
});
