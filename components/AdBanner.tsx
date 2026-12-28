import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  Linking,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Ad {
  id: string;
  title?: string;
  imageUrl: string;
  detailImageUrl?: string;
  link?: string;
}

interface AdBannerProps {
  ads?: Ad[];
  onAdPress?: (ad: Ad) => void;
}

const AdBanner: React.FC<AdBannerProps> = ({ ads = [], onAdPress }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [selectedAd, setSelectedAd] = useState<Ad | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const screenWidth = Dimensions.get("window").width;

  // Auto-cycling functionality
  useEffect(() => {
    if (ads.length <= 1) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % ads.length;
        const width = containerWidth || screenWidth - 40;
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
    } else {
      setSelectedAd(ad);
    }
  };

  const handleOpenLink = () => {
    const link = selectedAd?.link;
    if (!link) return;
    const isAllowedScheme = link.startsWith("https://") || link.startsWith("http://");
    if (!isAllowedScheme) return;
    Linking.openURL(link).catch(() => {
      // URL failed to open - silently ignore (e.g. no browser installed)
    });
  };

  const adModal = (
    <Modal visible={!!selectedAd} animationType="fade" transparent statusBarTranslucent>
      <SafeAreaView className="flex-1 bg-black" edges={["top", "bottom"]}>
        {/* Close button */}
        <TouchableOpacity
          onPress={() => setSelectedAd(null)}
          className="absolute top-14 right-4 z-10 h-9 w-9 items-center justify-center rounded-full bg-black/50"
        >
          <Ionicons name="close" size={22} color="white" />
        </TouchableOpacity>

        {/* Full-screen image */}
        <View className="flex-1 items-center justify-center px-4">
          {selectedAd && (
            <>
              <Image
                source={{ uri: selectedAd.detailImageUrl || selectedAd.imageUrl }}
                className="w-full rounded-xl"
                style={{ aspectRatio: 9 / 16 }}
                resizeMode="contain"
              />
              {selectedAd.title ? (
                <Text className="mt-4 text-white text-lg font-semibold text-center px-2">
                  {selectedAd.title}
                </Text>
              ) : null}
            </>
          )}
        </View>

        {/* Visit link button */}
        {selectedAd?.link ? (
          <View className="px-6 pb-8">
            <TouchableOpacity
              onPress={handleOpenLink}
              className="rounded-xl bg-[#00B0FF] py-4 items-center"
            >
              <Text className="text-white font-semibold text-base">Visit</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );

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
          <Text className="text-[15px] font-bold text-black">Advertise</Text>
          <Text className="text-[15px] font-bold text-black">with Us</Text>
        </View>
      </View>
    );
  }

  // Single ad - no carousel needed
  if (ads.length === 1) {
    return (
      <>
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
          {ads[0].title ? (
            <View className="absolute bottom-0 left-0 right-0 px-3 pb-2 pt-4">
              <View
                className="absolute bottom-0 left-0 right-0 top-0"
                style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
              />
              <Text
                className="text-white text-[13px] font-semibold"
                numberOfLines={1}
              >
                {ads[0].title}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
        {adModal}
      </>
    );
  }

  // Multiple ads - carousel
  const itemWidth = containerWidth || screenWidth - 40;

  return (
    <>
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
              {ad.title ? (
                <View className="absolute bottom-0 left-0 right-0 px-3 pb-2 pt-4">
                  <View
                    className="absolute bottom-0 left-0 right-0 top-0"
                    style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
                  />
                  <Text
                    className="text-white text-[13px] font-semibold"
                    numberOfLines={1}
                  >
                    {ad.title}
                  </Text>
                </View>
              ) : null}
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
      {adModal}
    </>
  );
};

export default AdBanner;

