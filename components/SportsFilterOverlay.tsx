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
  onSportSelect?: (sportId: string) => void;
  selectedSport?: string;
}

interface AnimatedSportButtonProps {
  sportId: string;
  isSelected: boolean;
  onPress: () => void;
  iconSource: any;
}

const AnimatedSportButton: React.FC<AnimatedSportButtonProps> = ({
  sportId,
  isSelected,
  onPress,
  iconSource,
}) => {
  const scale = useSharedValue(1);
  const backgroundColor = useSharedValue(0);
  
  // Update animations when selection changes
  useEffect(() => {
    scale.value = withSpring(isSelected ? 1.1 : 1, {
      damping: 15,
      stiffness: 150,
    });
    backgroundColor.value = withTiming(isSelected ? 1 : 0, {
      duration: 200,
    });
  }, [isSelected, scale, backgroundColor]);

  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      backgroundColor: interpolateColor(
        backgroundColor.value,
        [0, 1],
        ['transparent', '#00B0FF']
      ),
    };
  });

  const animatedIconStyle = useAnimatedStyle(() => {
    return {
      tintColor: interpolateColor(
        backgroundColor.value,
        [0, 1],
        ['#333', 'white']
      ),
    };
  });

  const handlePress = () => {
    // Add a small press animation
    scale.value = withSpring(0.95, { damping: 10, stiffness: 200 }, () => {
      scale.value = withSpring(isSelected ? 1.1 : 1, {
        damping: 15,
        stiffness: 150,
      });
    });
    onPress();
  };

  return (
    <TouchableOpacity onPress={handlePress}>
      <Animated.View
        className="h-12 w-14 items-center justify-center rounded-3xl"
        style={animatedButtonStyle}
      >
        <Animated.Image
          source={iconSource}
          style={[
            {
              width: 24,
              height: 24,
            },
            animatedIconStyle,
          ]}
          resizeMode="contain"
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const SportsFilterOverlay: React.FC<SportsFilterOverlayProps> = ({ 
  onSportSelect, 
  selectedSport
}) => {
  const userSports = useUserSportsInterests();
  const isLoading = useSportsLoading();
  const loadUserSportsInterests = useLoadUserSportsInterests();
  
  // State for expanded/collapsed overlay
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Animation values for the container
  const containerOpacity = useSharedValue(0);
  const containerTranslateY = useSharedValue(-20);
  const containerHeight = useSharedValue(60); // Initial height for single row

  useEffect(() => {
    // Load user sports interests when component mounts
    loadUserSportsInterests();
  }, [loadUserSportsInterests]);

  useEffect(() => {
    // Animate container entrance when sports are loaded
    if (!isLoading && userSports.length > 0) {
      containerOpacity.value = withTiming(1, { duration: 300 });
      containerTranslateY.value = withSpring(0, {
        damping: 15,
        stiffness: 100,
      });
    }
  }, [isLoading, userSports.length, containerOpacity, containerTranslateY]);

  // Handle container height animation when expanded/collapsed
  useEffect(() => {
    const totalSports = userSports.length;
    const sportsPerRow = 5;
    const rows = Math.ceil(totalSports / sportsPerRow);
    const rowsHeight = rows * 60 + (rows - 1) * 8; // 60px per row + 8px gap between rows
    const collapseButtonHeight = 40; // Height for collapse button area (8px margin + 32px button)
    const expandedHeight = rowsHeight + collapseButtonHeight;
    
    containerHeight.value = withSpring(
      isExpanded ? expandedHeight : 60,
      {
        damping: 15,
        stiffness: 100,
      }
    );
  }, [isExpanded, userSports.length, containerHeight]);

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: containerOpacity.value,
      transform: [{ translateY: containerTranslateY.value }],
    };
  });

  const animatedInnerContainerStyle = useAnimatedStyle(() => {
    return {
      height: containerHeight.value,
    };
  });

  if (isLoading || userSports.length === 0) {
    return null;
  }

  // Function to chunk array into groups
  const chunkArray = (array: string[], size: number) => {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  };

  // Rearrange sports to ensure selected sport is always visible
  const getDisplaySports = () => {
    if (!selectedSport) {
      return isExpanded ? userSports : userSports.slice(0, 4);
    }

    // Create a new array with selected sport first
    const reorderedSports = [
      selectedSport,
      ...userSports.filter(sport => sport !== selectedSport)
    ];

    if (isExpanded) {
      return reorderedSports;
    } else {
      // When collapsed, show selected sport + up to 3 more sports
      return reorderedSports.slice(0, 4);
    }
  };

  // Get sports to display based on expanded state and selection
  const displaySports = getDisplaySports();
  const sportsRows = chunkArray(displaySports, 5);

  return (
    <Animated.View 
      className="absolute left-4 right-4 top-4 z-20"
      style={animatedContainerStyle}
    >
      <Animated.View 
        className="overflow-hidden rounded-2xl bg-white px-4 py-3"
        style={animatedInnerContainerStyle}
      >
        {sportsRows.map((row, rowIndex) => (
          <Animated.View 
            key={rowIndex}
            className="flex-row items-center justify-between"
            style={{ 
              marginBottom: rowIndex < sportsRows.length - 1 ? 8 : 0 
            }}
          >
            {row.map((sportId) => {
              const isSelected = selectedSport === sportId;
              const iconSource = SPORTS_ICONS[sportId as keyof typeof SPORTS_ICONS];
              
              if (!iconSource) return null;
              
              return (
                <AnimatedSportButton
                  key={sportId}
                  sportId={sportId}
                  isSelected={isSelected}
                  onPress={() => onSportSelect?.(sportId)}
                  iconSource={iconSource}
                />
              );
            })}
            
            {/* Add settings icon to first row if not expanded */}
            {rowIndex === 0 && !isExpanded && (
              <>
                {/* Fill remaining slots with spacers if needed */}
                {Array.from({ length: 5 - row.length }).map((_, index) => (
                  <Animated.View key={`spacer-${index}`} className="h-12 w-14" />
                ))}
                
                {/* Settings icon - always show when not expanded */}
                <TouchableOpacity 
                  className="h-12 w-12 items-center justify-center rounded-full"
                  onPress={() => setIsExpanded(true)}
                >
                  <Animated.View
                    style={{
                      transform: [{ scale: 1 }],
                    }}
                  >
                    <Image
                      source={getUiIcon('filters')}
                      style={{
                        width: 24,
                        height: 24,
                        tintColor: '#333',
                      }}
                      resizeMode="contain"
                    />
                  </Animated.View>
                </TouchableOpacity>
              </>
            )}
          </Animated.View>
        ))}
        
        {/* Collapse button when expanded */}
        {isExpanded && (
          <Animated.View className="mt-2 flex-row justify-center">
            <TouchableOpacity 
              className="h-8 w-20 items-center justify-center rounded-full bg-gray-100"
              onPress={() => setIsExpanded(false)}
            >
              <Animated.View
                style={{
                  transform: [{ rotate: '180deg' }],
                }}
              >
                <Image
                  source={getUiIcon('filters')}
                  style={{
                    width: 16,
                    height: 16,
                    tintColor: '#666',
                  }}
                  resizeMode="contain"
                />
              </Animated.View>
            </TouchableOpacity>
          </Animated.View>
        )}
        
        {/* Expand button when a sport is selected and not expanded */}
        {selectedSport && !isExpanded && (
          <Animated.View className="absolute right-4 top-3">
            <TouchableOpacity 
              className="h-12 w-12 items-center justify-center rounded-full"
              onPress={() => setIsExpanded(true)}
            >
              <Animated.View
                style={{
                  transform: [{ scale: 1 }],
                }}
              >
                <Image
                  source={getUiIcon('filters')}
                  style={{
                    width: 24,
                    height: 24,
                    tintColor: '#333',
                  }}
                  resizeMode="contain"
                />
              </Animated.View>
            </TouchableOpacity>
          </Animated.View>
        )}
      </Animated.View>
    </Animated.View>
  );
};

export default SportsFilterOverlay;
