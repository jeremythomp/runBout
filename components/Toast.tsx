import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export type ToastVariant = "success" | "error" | "info" | "warning";

const VARIANT_CONFIG: Record<
  ToastVariant,
  { icon: keyof typeof Ionicons.glyphMap; accent: string }
> = {
  success: { icon: "checkmark-circle", accent: "#10B981" },
  error: { icon: "close-circle", accent: "#EF4444" },
  info: { icon: "information-circle", accent: "#00B0FF" },
  warning: { icon: "warning", accent: "#F59E0B" },
};

const ENTER_MS = 280;
const EXIT_MS = 240;
const OFF_BOTTOM = 88;

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastProps {
  message: string;
  variant?: ToastVariant;
  /** Visible duration in ms before slide-out (default 3000). */
  duration?: number;
  /** Optional trailing action button (e.g. "Undo"). */
  action?: ToastAction;
  onHide: () => void;
  /**
   * "modal" (default) presents via a root-level Modal, which is refused by
   * iOS when another Modal (e.g. an admin sheet) is already presented.
   * "inline" renders as an absolutely positioned overlay instead, so it can
   * be mounted inside another Modal's content tree.
   */
  presentation?: "modal" | "inline";
}

export default function Toast({
  message,
  variant = "success",
  duration = 3000,
  action,
  onHide,
  presentation = "modal",
}: ToastProps) {
  const translateY = useSharedValue(OFF_BOTTOM);
  const opacity = useSharedValue(0);
  const hideScheduledRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { icon, accent } = VARIANT_CONFIG[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  useEffect(() => {
    translateY.value = withTiming(0, { duration: ENTER_MS });
    opacity.value = withTiming(1, { duration: ENTER_MS });

    hideScheduledRef.current = setTimeout(() => {
      translateY.value = withTiming(OFF_BOTTOM, { duration: EXIT_MS }, (finished) => {
        if (finished) {
          runOnJS(onHide)();
        }
      });
      opacity.value = withTiming(0, { duration: EXIT_MS });
    }, duration);

    return () => {
      if (hideScheduledRef.current) {
        clearTimeout(hideScheduledRef.current);
        hideScheduledRef.current = null;
      }
    };
    // Mount-only: each Toast instance runs enter → delayed exit once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const content = (
    <View
      style={
        presentation === "inline"
          ? [styles.overlay, StyleSheet.absoluteFillObject]
          : styles.overlay
      }
      pointerEvents="box-none"
    >
      <Animated.View style={[styles.pill, animatedStyle]} accessibilityRole="alert">
        <Ionicons name={icon} size={18} color={accent} style={styles.icon} />
        <Text style={styles.text} numberOfLines={2}>
          {message}
        </Text>
        {action ? (
          <Pressable
            onPress={() => {
              action.onPress();
              onHide();
            }}
            style={styles.actionButton}
          >
            <Text style={styles.actionText}>{action.label}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );

  if (presentation === "inline") {
    return content;
  }

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent>
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: 32,
    backgroundColor: "transparent",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "92%",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: "#1C1C1E",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  icon: {
    marginRight: 10,
  },
  text: {
    flexShrink: 1,
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  actionButton: {
    marginLeft: 8,
    paddingHorizontal: 4,
  },
  actionText: {
    color: "#53E8F9",
    fontSize: 13.5,
    fontWeight: "700",
  },
});
