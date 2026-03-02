import { Text, TouchableOpacity, View, Image } from "react-native";
import { modeStyles as styles } from "./modeStyles";

const ModeCard = ({ mode, title, icon, subtitle, selectedMode, onSelect }) => {
  const isSelected = selectedMode === mode;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => onSelect(mode)}
      style={[styles.card, isSelected && styles.cardSelected]}
    >
      <Image source={icon} style={styles.cardIcon} resizeMode="contain" />
      <View style={styles.cardTextContainer}>
        <Text style={[styles.cardTitle, isSelected && styles.textSelected]}>
          {title}
        </Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      {isSelected && <View style={styles.checkRing} />}
    </TouchableOpacity>
  );
};

export default ModeCard;
