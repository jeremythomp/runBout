import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { getUiIcon } from "@/utils/icons";

interface FacilityProfileSectionProps {
  title: string;
  isExpanded?: boolean;
  onToggle?: () => void;
  onEdit?: () => void;
  showEditButton?: boolean;
  children: React.ReactNode;
}

export default function FacilityProfileSection({
  title,
  isExpanded: controlledIsExpanded,
  onToggle,
  onEdit,
  showEditButton = false,
  children,
}: FacilityProfileSectionProps) {
  const [internalIsExpanded, setInternalIsExpanded] = React.useState(false);

  // Use controlled or uncontrolled state
  const isExpanded = controlledIsExpanded !== undefined ? controlledIsExpanded : internalIsExpanded;

  // Shared values for animations
  const progress = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const contentOpacity = useSharedValue(0);

  useEffect(() => {
    const targetValue = isExpanded ? 1 : 0;
    progress.value = withSpring(targetValue, {
      damping: 20,
      stiffness: 200,
      mass: 0.5,
    });
    contentOpacity.value = withTiming(targetValue, {
      duration: 200,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    });
  }, [isExpanded, progress, contentOpacity]);

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalIsExpanded(!internalIsExpanded);
    }
  };

  // Animated style for chevron rotation (0° collapsed = right, 90° expanded = down)
  const chevronStyle = useAnimatedStyle(() => {
    const rotation = interpolate(progress.value, [0, 1], [0, 90]);
    return {
      transform: [{ rotate: `${rotation}deg` }],
    };
  });

  // Animated style for content container
  const contentContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: contentOpacity.value,
      transform: [
        {
          translateY: interpolate(progress.value, [0, 1], [-8, 0]),
        },
      ],
    };
  });

  return (
    <View>
      {/* Section Header */}
      <TouchableOpacity
        onPress={handleToggle}
        style={styles.header}
        activeOpacity={0.7}
      >
        <View style={styles.headerContent}>
          <Text style={styles.title}>{title}</Text>
        </View>

        {/* Chevron Icon - Triangle pointing right, rotates down when expanded */}
        <Animated.View style={[styles.chevronContainer, chevronStyle]}>
          <View style={styles.triangle} />
        </Animated.View>
      </TouchableOpacity>

      {/* Divider Line */}
      <View style={styles.divider} />

      {/* Expanded Content */}
      {isExpanded && (
        <Animated.View style={[styles.contentContainer, contentContainerStyle]}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}

// Editable Field Component to be used inside sections
interface EditableFieldProps {
  label: string;
  value: string | undefined;
  onEdit?: () => void;
  multiline?: boolean;
}

export function EditableField({ label, value, onEdit, multiline = false }: EditableFieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldValueRow}>
        <Text style={[styles.fieldValue, multiline && styles.fieldValueMultiline]} numberOfLines={multiline ? undefined : 1}>
          {value || "Not set"}
        </Text>
        {onEdit && (
          <TouchableOpacity onPress={onEdit} style={styles.editButton} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Image
              source={getUiIcon("edit")}
              style={styles.editIcon}
              resizeMode="contain"
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 26,
    paddingVertical: 16,
  },
  headerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 16,
    color: "#000000",
    textTransform: "capitalize",
  },
  chevronContainer: {
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  triangle: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 7,
    borderRightWidth: 0,
    borderBottomWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: "#626670",
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
    borderTopColor: "transparent",
  },
  divider: {
    height: 1,
    backgroundColor: "#D1D5DB",
    marginHorizontal: 26,
  },
  contentContainer: {
    paddingHorizontal: 26,
    paddingTop: 16,
    paddingBottom: 20,
  },
  // Field styles
  fieldContainer: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 10,
    color: "#000000",
    marginBottom: 6,
  },
  fieldValueRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  fieldValue: {
    fontFamily: "Inter",
    fontWeight: "400",
    fontSize: 14,
    color: "#000000",
    flex: 1,
    lineHeight: 17,
  },
  fieldValueMultiline: {
    fontSize: 12,
    lineHeight: 20,
    paddingRight: 8,
  },
  editButton: {
    padding: 4,
    marginLeft: 8,
  },
  editIcon: {
    width: 11,
    height: 11,
    tintColor: "#000000",
  },
});
