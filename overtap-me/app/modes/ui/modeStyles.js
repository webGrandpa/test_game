import { StyleSheet } from "react-native";

/**
 * Shared styles used by ModeCard, SplitOption, and mode screens.
 * Extracted to break the require cycle between private.js ↔ ModeCard/SplitOption.
 */
export const modeStyles = StyleSheet.create({
  // Card Styles (used by ModeCard)
  card: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardSelected: {
    backgroundColor: "white",
    transform: [{ scale: 1.02 }],
    borderWidth: 3,
    borderColor: "#FFD700",
  },
  cardIcon: { width: 100, height: 100, marginTop: -20, marginBottom: -20 },
  cardTextContainer: { alignItems: "center", marginTop: 10, marginBottom: 5 },
  cardTitle: {
    fontFamily: "TitanOne_400Regular",
    fontSize: 13,
    color: "#444",
    textAlign: "center",
  },
  textSelected: { color: "#000" },
  cardSubtitle: {
    fontSize: 10,
    color: "#888",
    fontWeight: "600",
    textAlign: "center",
    marginTop: 2,
  },
  checkRing: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FFD700",
  },

  // Split Styles (used by SplitOption)
  splitCard: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    padding: 10,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  splitCardSelected: { backgroundColor: "white", borderColor: "#FFD700" },
  splitTitle: {
    color: "gray",
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 4,
    textAlign: "center",
  },
  splitDesc: {
    color: "rgba(88, 87, 87, 0.70)",
    fontSize: 9,
    textAlign: "center",
    lineHeight: 12,
  },
});
