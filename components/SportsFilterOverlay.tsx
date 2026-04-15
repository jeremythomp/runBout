import { useLoadUserSportsInterests, useSportsLoading, useUserSportsInterests } from '@/stores/sportsStore';
import { SPORTS_ICONS, getUiIcon } from '@/utils/icons';
import React, { useEffect, useState } from 'react';
import { Image, TouchableOpacity } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from 'react-native-reanimated';

interface SportsFilterOverlayProps {
  onToggleSport: (sportId: string) => void;
  selectedSports: string[];
}

interface AnimatedSportButtonProps {
  sportId: string;
  isSelected: boolean;
  onPress: () => void;
  iconSource: any;
}

const SPORTS_PER_ROW = 5;

const AnimatedSportButton: React.FC<AnimatedSportButtonProps> = ({
  isSelected,
  onPress,
  iconSource,
}) => {
  const scale = useSharedValue(1);
  const selectedProgress = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(isSelected ? 1.08 : 1, {
      damping: 15,
      stiffness: 150,
    });
    selectedProgress.value = withTiming(isSelected ? 1 : 0, { duration: 200 });
  }, [isSelected, scale, selectedProgress]);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      ['transparent', '#00B0FF']
    ),
  }));

  const animatedIconStyle = useAnimatedStyle(() => ({
    tintColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      ['#333333', '#FFFFFF']
    ),
  }));

  const handlePress = () => {
    scale.value = withSpring(0.9, { damping: 10, stiffness: 200 }, () => {
      scale.value = withSpring(isSelected ? 1 : 1.08, {
        damping: 15,
        stiffness: 150,
      });
    });
    onPress();
  };

  return (
    <TouchableOpacity onPress={handlePress} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
      <Animated.View
        className="h-10 w-14 items-center justify-center rounded-3xl"
        style={animatedButtonStyle}
      >
        <Animated.Image
          source={iconSource}
          style={[{ width: 22, height: 22 }, animatedIconStyle]}
          resizeMode="contain"
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const SportsFilterOverlay: React.FC<SportsFilterOverlayProps> = ({
  onToggleSport,
  selectedSports,
}) => {
  const userSports = useUserSportsInterests();
  const isLoading = useSportsLoading();
  const loadUserSportsInterests = useLoadUserSportsInterests();

  const [isExpanded, setIsExpanded] = useState(false);

  const containerOpacity = useSharedValue(0);
  const containerTranslateY = useSharedValue(-20);
  const containerHeight = useSharedValue(57);

  useEffect(() => {
    loadUserSportsInterests();
  }, [loadUserSportsInterests]);

  useEffect(() => {
    if (!isLoading && userSports.length > 0) {
      containerOpacity.value = withTiming(1, { duration: 300 });
      containerTranslateY.value = withSpring(0, { damping: 15, stiffness: 100 });
    }
  }, [isLoading, userSports.length, containerOpacity, containerTranslateY]);

  useEffect(() => {
    if (isExpanded) {
      const totalRows = Math.ceil(userSports.length / SPORTS_PER_ROW);
      // 57px per row + 8px gap between rows + 12px vertical padding (top+bottom 6px each)
      const expandedHeight = totalRows * 57 + (totalRows - 1) * 8 + 12;
      containerHeight.value = withSpring(expandedHeight, { damping: 15, stiffness: 100 });
    } else {
      containerHeight.value = withSpring(57, { damping: 15, stiffness: 100 });
    }
  }, [isExpanded, userSports.length, containerHeight]);

  const animatedWrapperStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [{ translateY: containerTranslateY.value }],
  }));

  const animatedContainerStyle = useAnimatedStyle(() => ({
    height: containerHeight.value,
  }));

  if (isLoading || userSports.length === 0) {
    return null;
  }

  const chunkArray = (array: string[], size: number): string[][] => {
    const chunks: string[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  };

  // Collapsed: show first SPORTS_PER_ROW sports only; expanded: show all
  const displaySports = isExpanded ? userSports : userSports.slice(0, SPORTS_PER_ROW);
  const sportsRows = chunkArray(displaySports, SPORTS_PER_ROW);
  const hasMoreSports = userSports.length > SPORTS_PER_ROW;

  return (
    <Animated.View
      className="absolute left-4 right-4 top-4 z-20"
      style={animatedWrapperStyle}
    >
      <Animated.View
        className="overflow-hidden rounded-[10px] bg-white px-3"
        style={animatedContainerStyle}
      >
        {sportsRows.map((row, rowIndex) => (
          <Animated.View
            key={rowIndex}
            className="flex-row items-center justify-between"
            style={{
              height: 57,
              marginTop: rowIndex > 0 ? 8 : 0,
            }}
          >
            {/* Sport buttons */}
            <Animated.View className="flex-1 flex-row items-center justify-around">
              {row.map((sportId) => {
                const iconSource = SPORTS_ICONS[sportId as keyof typeof SPORTS_ICONS];
                if (!iconSource) return null;
                return (
                  <AnimatedSportButton
                    key={sportId}
                    sportId={sportId}
                    isSelected={selectedSports.includes(sportId)}
                    onPress={() => onToggleSport(sportId)}
                    iconSource={iconSource}
                  />
                );
              })}

              {/* Fill empty slots in last row so filter icon stays right-aligned */}
              {rowIndex === sportsRows.length - 1 &&
                row.length < SPORTS_PER_ROW &&
                Array.from({ length: SPORTS_PER_ROW - row.length }).map((_, i) => (
                  <Animated.View key={`spacer-${i}`} className="h-10 w-14" />
                ))}
            </Animated.View>

            {/* Filter icon — only on the first row, only when there are more sports */}
            {rowIndex === 0 && hasMoreSports && (
              <TouchableOpacity
                className="ml-1 h-11 w-11 items-center justify-center rounded-full"
                onPress={() => setIsExpanded((prev) => !prev)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Image
                  source={getUiIcon('filters')}
                  style={{
                    width: 22,
                    height: 22,
                    tintColor: isExpanded ? '#00B0FF' : '#333333',
                  }}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            )}
          </Animated.View>
        ))}
      </Animated.View>
    </Animated.View>
  );
};

export default SportsFilterOverlay;
