import { Event } from "@/services/EventService";
import React from "react";
import {
    Modal,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import EventDetailsCard from "./EventDetailsCard";

interface EventDetailsModalProps {
  visible: boolean;
  event: Event | null;
  onClose: () => void;
}

const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  visible,
  event,
  onClose,
}) => {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    if (visible) {
      scale.value = withSpring(1, { damping: 15, stiffness: 150 });
      opacity.value = withTiming(1, { duration: 200 });
    } else {
      scale.value = withTiming(0.8, { duration: 150 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    };
  });

  const backdropStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  if (!event) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <View className="flex-1">
        {/* Backdrop */}
        <Animated.View
          style={[backdropStyle]}
          className="absolute inset-0 bg-black/50"
        >
          <TouchableWithoutFeedback onPress={onClose}>
            <View className="flex-1" />
          </TouchableWithoutFeedback>
        </Animated.View>

        {/* Modal Content */}
        <View className="flex-1 items-center justify-center px-6">
          <Animated.View style={[animatedStyle]} className="w-full max-w-md">
            {/* Close Button */}
            <TouchableOpacity
              onPress={onClose}
              className="absolute -top-12 right-0 z-10 h-10 w-10 items-center justify-center rounded-full bg-white/20"
              activeOpacity={0.8}
            >
              <Text className="text-2xl font-bold text-white">×</Text>
            </TouchableOpacity>

            {/* Event Details Card */}
            <View className="w-full">
              <EventDetailsCard event={event} />
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

export default EventDetailsModal;
