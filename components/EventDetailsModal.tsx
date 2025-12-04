import { Event } from "@/services/EventService";
import { useIsEventLiked, useToggleEventLike } from "@/stores/eventStore";
import React, { useCallback, useState } from "react";
import {
    Image,
    Modal,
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
  isPastEvent?: boolean;
}

const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  visible,
  event,
  onClose,
  isPastEvent = false,
}) => {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);
  
  // Like functionality
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const toggleEventLike = useToggleEventLike();
  const isLiked = useIsEventLiked(event?.id || "");
  
  const handleLikePress = useCallback(async () => {
    if (isTogglingLike || !event) return;
    
    setIsTogglingLike(true);
    try {
      await toggleEventLike(event.id);
    } catch (error) {
      console.error("Error toggling like:", error);
    } finally {
      setIsTogglingLike(false);
    }
  }, [event, isTogglingLike, toggleEventLike]);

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
        {/* Backdrop with Blur Effect */}
        <Animated.View
          style={[backdropStyle]}
          className="absolute inset-0 bg-white/60"
        >
          <TouchableWithoutFeedback onPress={onClose}>
            <View className="flex-1" />
          </TouchableWithoutFeedback>
        </Animated.View>

        {/* Modal Content */}
        <View className="flex-1 items-center justify-center px-9">
          <Animated.View style={[animatedStyle]} className="w-full max-w-[296px]">
            {/* Like Button - Top Right (only for past events) */}
            {isPastEvent && (
              <TouchableOpacity
                onPress={handleLikePress}
                activeOpacity={0.7}
                className="absolute -right-2 -top-2 z-10 h-10 w-10 items-center justify-center rounded-full bg-white shadow-md"
                style={{ elevation: 4 }}
              >
                <Image
                  source={require("@/assets/images/icons/sports/Runbout_Icons__Like.png")}
                  resizeMode="contain"
                  style={{
                    width: 22,
                    height: 22,
                    tintColor: isLiked ? "#00B0FF" : "#626670",
                  }}
                />
              </TouchableOpacity>
            )}
            {/* Event Details Card */}
            <View className="w-full rounded-xl shadow-lg">
              <EventDetailsCard event={event} />
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

export default EventDetailsModal;
