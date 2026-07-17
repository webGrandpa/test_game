import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ScreenWrapper from "../../components/ScreenWrapper";
import CartoonButton from "../../components/CartoonButton";
import MatchmakingService from "../../services/MatchmakingService";
import RoomService from "../../services/RoomService";
import ModeLoader from "../../components/ModeLoader";
import { useAlert } from "../../context/AlertContext";
import ModeCard from "./ui/ModeCard";
import { raceWithTimeout } from "../../utils/promiseUtils";

const MATCHMAKING_TIMEOUT_MS = 20000;

const MODE_ICONS = {
  online_duel: require("../../assets/images/modes/mode_online_1v1.png"),
  online_royale: require("../../assets/images/modes/mode_royale.png"),
};

export default function OnlineModeScreen() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState("online_duel");
  const { showAlert } = useAlert();
  const [isCreating, setIsCreating] = useState(false);

  // 🛡️ ძებნის იდენტიფიკატორი: Cancel/timeout-ის შემდეგ დაგვიანებული შედეგი იგნორირდება
  const searchIdRef = useRef(0);

  const handleMatchmaking = async () => {
    if (isCreating) return;
    setIsCreating(true);
    const searchId = ++searchIdRef.current;

    const matchPromise = (async () => {
      const name = (await AsyncStorage.getItem("userName")) || "Unknown";
      return MatchmakingService.findOrCreateMatch(name, selectedMode);
    })();

    // 🧹 გაუქმებულ/გაგვიანებულ ძებნას თავად უნდა მოვუაროთ: თუ ოთახს ჩვენ ვქმნიდით —
    // ცარიელი წაიშალოს; თუ სხვის ოთახს ვუერთდებოდით — ჩვენი ჩანაწერი ამოვშალოთ,
    // თორემ მოწინააღმდეგე "მოჩვენების" წინააღმდეგ დაიწყებდა თამაშს
    const cleanupStaleMatch = (match) => {
      if (!match) return;
      if (match.playerId) {
        RoomService.leaveRoom(match.roomId, match.playerId);
      } else if (match.roomId) {
        RoomService.deleteRoomIfEmpty(match.roomId);
      }
    };

    try {
      // ⏳ ცუდ ინტერნეტზე უსასრულოდ რომ არ დაეკიდოს
      const match = await raceWithTimeout(matchPromise, MATCHMAKING_TIMEOUT_MS, "MATCHMAKING_TIMEOUT");

      if (searchIdRef.current !== searchId) {
        cleanupStaleMatch(match); // მოძებნა გაუქმდა სანამ ველოდებოდით
        return;
      }
      router.replace(`/lobby/${match.roomId}`);
    } catch (error) {
      // ფონზე მაინც რომ დასრულდეს, ობოლი კვალი არ დარჩეს
      matchPromise.then(cleanupStaleMatch).catch(() => {});
      if (searchIdRef.current !== searchId) return; // გაუქმებულია — ალერტი აღარ გვჭირდება
      setIsCreating(false);
      showAlert(
        "Error",
        error.message === "MATCHMAKING_TIMEOUT"
          ? "Connection is slow. Check your internet and try again."
          : "Could not find a match. Try again."
      );
    }
  };

  const handleCancelSearch = () => {
    searchIdRef.current += 1; // მიმდინარე ძებნის შედეგი აღარ ჩაითვლება
    setIsCreating(false);
  };

  return (
    <ScreenWrapper variant="blue">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>ONLINE ARENA</Text>

        {/* 1. SELECTION CARDS */}
        <View style={styles.glassContainer}>
          <Text style={styles.sectionLabel}>SELECT COMPETITION</Text>
          <View style={styles.grid}>
            <ModeCard
              mode="online_duel"
              title="1 vs 1"
              icon={MODE_ICONS.online_duel}
              subtitle="Ranked Match"
              selectedMode={selectedMode}
              onSelect={setSelectedMode}
            />
            <ModeCard
              mode="online_royale"
              title="ROYALE"
              icon={MODE_ICONS.online_royale}
              subtitle="5 Players"
              selectedMode={selectedMode}
              onSelect={setSelectedMode}
            />
          </View>
        </View>

        {/* 2. INFO TEXT */}
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>
            {selectedMode === "online_duel" ? "RANKED DUEL" : "BATTLE ROYALE"}
          </Text>
          <Text style={styles.infoText}>
            {selectedMode === "online_duel"
              ? "Face off against one random opponent. Winner takes +25 Rank Points."
              : "Chaos mode! 5 players enter, only 1 survives. Winner takes +100 Rank Points."}
          </Text>
        </View>

        {/* 3. FOOTER ACTIONS */}
        <View style={styles.footer}>
          {/* Main Action */}
          <CartoonButton
            title={isCreating ? "SEARCHING..." : "FIND MATCH"}
            variant="blue"
            onPress={handleMatchmaking}
            style={{ opacity: isCreating ? 0.7 : 1 }}
          />

          {/* 👇 HERE IS THE BACK BUTTON YOU ASKED FOR */}
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>BACK TO MENU</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <ModeLoader
        visible={isCreating}
        mode={selectedMode}
        message="SEARCHING FOR OPPONENTS..."
        onCancel={handleCancelSearch}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 15,
    paddingBottom: 30,
    flexGrow: 1,
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "TitanOne_400Regular",
    fontSize: 36,
    color: "white",
    textAlign: "center",
    marginBottom: 20,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  glassContainer: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 24,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  sectionLabel: {
    fontFamily: "TitanOne_400Regular",
    color: "rgba(255,255,255,0.6)",
    fontSize: 14,
    marginBottom: 10,
    textAlign: "center",
    letterSpacing: 1,
  },
  grid: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  infoBox: {
    backgroundColor: "rgba(0,0,0,0.2)",
    padding: 15,
    borderRadius: 15,
    marginBottom: 30,
  },
  infoTitle: {
    color: "white",
    fontWeight: "bold",
    marginBottom: 5,
    fontSize: 16,
  },
  infoText: { color: "rgba(255,255,255,0.8)", fontSize: 14, lineHeight: 20 },
  footer: { marginTop: "auto", width: "100%", alignItems: "center" },

  backButton: { marginTop: 20, padding: 10 },
  backButtonText: {
    color: "rgba(88, 87, 87, 0.7)",
    fontWeight: "bold",
    fontSize: 14,
    letterSpacing: 1,
    textDecorationLine: "underline",
    top: -20,
  },
});
