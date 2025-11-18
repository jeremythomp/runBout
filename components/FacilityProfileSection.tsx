import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, Animated } from "react-native";
import { getUiIcon } from "@/utils/icons";

interface FacilityProfileSectionProps {
  title: string;
  isExpanded?: boolean;
  onToggle?: () => void;
  onEdit?: () => void;
  children: React.ReactNode;
}

export default function FacilityProfileSection({
  title,
  isExpanded: controlledIsExpanded,
  onToggle,
  onEdit,
  children,
}: FacilityProfileSectionProps) {
  const [internalIsExpanded, setInternalIsExpanded] = useState(false);
  const [rotateAnim] = useState(new Animated.Value(0));

  // Use controlled or uncontrolled state
  const isExpanded = controlledIsExpanded !== undefined ? controlledIsExpanded : internalIsExpanded;

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalIsExpanded(!internalIsExpanded);
    }

    // Animate chevron rotation
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View>
      {/* Section Header */}
      <TouchableOpacity
        onPress={handleToggle}
        className="flex-row items-center justify-between border-b border-gray-300 px-4 py-4"
      >
        <View className="flex-1 flex-row items-center">
          <Text className="text-lg font-semibold text-gray-800 uppercase">
            {title}
          </Text>
        </View>
        
        {/* Chevron Icon */}
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <Image
            source={require("@/assets/images/icons/sports/Runbout_Icons__Home.png")}
            className="h-5 w-5"
            resizeMode="contain"
            style={{ tintColor: "#626670" }}
          />
        </Animated.View>
      </TouchableOpacity>

      {/* Expanded Content */}
      {isExpanded && (
        <View className="px-4 py-4 bg-white">
          {children}
          
          {/* Edit Button */}
          {onEdit && (
            <TouchableOpacity
              onPress={onEdit}
              className="mt-4 flex-row items-center justify-center rounded-lg bg-[#00B0FF] px-4 py-3"
            >
              <Image
                source={getUiIcon("edit")}
                style={{
                  width: 16,
                  height: 16,
                  tintColor: "#FFF",
                  marginRight: 8,
                }}
                resizeMode="contain"
              />
              <Text className="text-sm font-semibold text-white">
                EDIT {title.toUpperCase()}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

