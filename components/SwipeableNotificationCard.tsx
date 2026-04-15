import { Dimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const SCREEN_WIDTH = Dimensions.get("window").width;
const DISMISS_THRESHOLD = 100;
const SLIDE_DURATION = 220;
const COLLAPSE_DURATION = 280;

interface SwipeableNotificationCardProps {
  onDismiss: () => void;
  children: React.ReactNode;
}

export default function SwipeableNotificationCard({
  onDismiss,
  children,
}: SwipeableNotificationCardProps) {
  const translateX = useSharedValue(0);
  const cardHeight = useSharedValue<number>(0);
  const measuredHeight = useSharedValue<number>(0);
  const marginBottom = useSharedValue(12);
  const opacity = useSharedValue(1);
  const isMeasured = useSharedValue(false);

  const pan = Gesture.Pan()
    .activeOffsetX(20)
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      translateX.value = Math.max(0, e.translationX);
    })
    .onEnd((e) => {
      if (e.translationX > DISMISS_THRESHOLD) {
        translateX.value = withTiming(SCREEN_WIDTH, { duration: SLIDE_DURATION });
        opacity.value = withTiming(0, { duration: SLIDE_DURATION });
        cardHeight.value = withTiming(0, { duration: COLLAPSE_DURATION });
        marginBottom.value = withTiming(0, { duration: COLLAPSE_DURATION }, () => {
          runOnJS(onDismiss)();
        });
      } else {
        translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    const height =
      isMeasured.value && cardHeight.value === 0
        ? cardHeight.value
        : undefined;

    return {
      transform: [{ translateX: translateX.value }],
      opacity: opacity.value,
      marginBottom: marginBottom.value,
      overflow: "hidden",
      ...(height !== undefined ? { height } : {}),
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={animatedStyle}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0 && !isMeasured.value) {
            measuredHeight.value = h;
            cardHeight.value = h;
            isMeasured.value = true;
          }
        }}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
