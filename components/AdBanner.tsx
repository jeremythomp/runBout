import React, { useEffect, useRef, useState } from "react";
import { Dimensions, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";

interface Ad {
  id: string;
  imageUrl: string;
  link?: string;
}

interface AdBannerProps {
  ads?: Ad[];
  onAdPress?: (ad: Ad) => void;
}

const AdBanner: React.FC<AdBannerProps> = ({ ads = [], onAdPress }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const screenWidth = Dimensions.get("window").width;

  // Auto-cycling functionality
  useEffect(() => {
    if (ads.length <= 1) {
      // No need to cycle if there's only one ad or no ads
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Auto-advance every 5 seconds
    intervalRef.current = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % ads.length;
        const width = containerWidth || screenWidth - 40;
        // Scroll to next ad
        scrollViewRef.current?.scrollTo({
          x: nextIndex * width,
          animated: true,
        });
        return nextIndex;
      });
    }, 5000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [ads.length, screenWidth, containerWidth]);

  const handleScroll = (event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const width = containerWidth || screenWidth - 40;
    const index = Math.round(scrollPosition / width);
    setCurrentIndex(index);
  };

  const handleLayout = (event: any) => {
    const { width } = event.nativeEvent.layout;
    setContainerWidth(width);
  };

  const handleAdPress = (ad: Ad) => {
    if (onAdPress) {
      onAdPress(ad);
    } else if (ad.link) {
      // Default behavior: open link if provided
      // This can be replaced with Linking.openURL(ad.link) when needed
      console.log("Ad clicked:", ad.link);
    }
  };

  // Show placeholder if no ads
  if (ads.length === 0) {
    return (
      <View className="relative h-[88px] overflow-hidden rounded-xl">
        <Image
          source={require("@/assets/images/ad_placeholder.jpg")}
          className="h-full w-full"
          resizeMode="cover"
        />
        <View className="absolute left-0 top-0 bottom-0 flex-col items-start justify-center pl-4">
          <Text className="text-[15px] font-bold text-black">
            Advertise
          </Text>
          <Text className="text-[15px] font-bold text-black">
            with Us
          </Text>
        </View>
      </View>
    );
  }

  // Single ad - no carousel needed
  if (ads.length === 1) {
    return (
      <TouchableOpacity
        onPress={() => handleAdPress(ads[0])}
        activeOpacity={0.8}
        className="h-[88px] overflow-hidden rounded-xl"
      >
        <Image
          source={{ uri: ads[0].imageUrl }}
          className="h-full w-full"
          resizeMode="cover"
        />
      </TouchableOpacity>
    );
  }

  // Multiple ads - carousel
  const itemWidth = containerWidth || screenWidth - 40;
  
  return (
    <View 
      className="h-[88px] overflow-hidden rounded-xl"
      onLayout={handleLayout}
    >
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        className="h-full w-full"
      >
        {ads.map((ad) => (
          <TouchableOpacity
            key={ad.id}
            onPress={() => handleAdPress(ad)}
            activeOpacity={0.8}
            style={{ width: itemWidth }}
            className="h-full"
          >
            <Image
              source={{ uri: ad.imageUrl }}
              className="h-full w-full"
              resizeMode="cover"
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Indicator Dots */}
      <View className="absolute bottom-2 left-0 right-0 flex-row items-center justify-center gap-1.5">
        {ads.map((_, index) => (
          <View
            key={index}
            className={`h-1.5 rounded-full ${
              index === currentIndex ? "w-6 bg-white" : "w-1.5 bg-white/50"
            }`}
          />
        ))}
      </View>
    </View>
  );
};

export default AdBanner;

