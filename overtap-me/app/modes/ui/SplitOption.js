import { Text, TouchableOpacity } from "react-native";
import { modeStyles as styles } from "./modeStyles";

const SplitOption = ({ id, title, desc, selected, onSelect }) => {
  const isSelected = selected === id;
  return (
    <TouchableOpacity
      onPress={() => onSelect(id)}
      style={[styles.splitCard, isSelected && styles.splitCardSelected]}
    >
      <Text style={[styles.splitTitle, isSelected && styles.textSelected]}>
        {title}
      </Text>
      <Text style={styles.splitDesc}>{desc}</Text>
    </TouchableOpacity>
  );
};

export default SplitOption;
