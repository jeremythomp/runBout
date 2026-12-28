import { Facility } from '@/services/FacilityService';
import { formatTimeDisplay, todayKey } from '@/utils/openingHours';
import { truncateText } from '@/utils/text';
import React, { useMemo } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';

interface FacilityCardCarouselProps {
  facility: Facility;
  isSelected?: boolean;
  onPress?: (facility: Facility) => void;
}

const FacilityCardCarousel: React.FC<FacilityCardCarouselProps> = ({
  facility,
  isSelected = false,
  onPress,
}) => {
  const todayHours = useMemo(() => {
    if (!facility.openingHours) return null;
    const hours = facility.openingHours[todayKey()];
    if (!hours) return null;
    return hours.isOpen
      ? `${formatTimeDisplay(hours.openTime)} – ${formatTimeDisplay(hours.closeTime)}`
      : 'Closed today';
  }, [facility.openingHours]);

  const borderColor = isSelected ? '#00B0FF' : '#E5E7EB';
  const address = facility.address || facility.location.address;

  return (
    <TouchableOpacity
      onPress={() => onPress?.(facility)}
      activeOpacity={0.85}
    >
      <View
        className="mr-4 h-[180] w-[332] rounded-xl border-2 bg-white p-4"
        style={{ borderColor }}
      >
        {/* Header row */}
        <View className="mb-2 flex-row items-start justify-between">
          <View className="flex-1 pr-2">
            <Text
              className="text-xl font-bold text-[#22272D]"
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {facility.facilityName}
            </Text>
            <View className="mt-1 self-start rounded-full bg-[#E6F7FF] px-2.5 py-0.5">
              <Text className="text-xs font-semibold text-[#00B0FF]">
                {facility.facilityType}
              </Text>
            </View>
          </View>
        </View>

        {/* Address */}
        <View className="mb-2 flex-row items-center gap-1.5">
          <Image
            source={require('@/assets/images/icons/sports/Runbout_Icons__MapView.png')}
            style={{ width: 14, height: 14, tintColor: '#00B0FF' }}
            resizeMode="contain"
          />
          <Text
            className="flex-1 text-sm text-[#969696]"
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {address ? truncateText(address) : null}
          </Text>
        </View>

        {/* Phone */}
        {!!facility.phone && (
          <View className="mb-2 flex-row items-center gap-1.5">
            <Image
              source={require('@/assets/images/icons/sports/Runbout_Icons__Notifications.png')}
              style={{ width: 14, height: 14, tintColor: '#00B0FF' }}
              resizeMode="contain"
            />
            <Text className="text-sm text-[#969696]">{facility.phone}</Text>
          </View>
        )}

        {/* Hours */}
        {todayHours && (
          <View className="mb-2 flex-row items-center gap-1.5">
            <Image
              source={require('@/assets/images/icons/sports/Runbout_Icons__Time.png')}
              style={{ width: 14, height: 14, tintColor: '#00B0FF' }}
              resizeMode="contain"
            />
            <Text className="text-sm text-[#969696]">{todayHours}</Text>
          </View>
        )}

        {/* Amenities preview */}
        {facility.amenities && facility.amenities.filter(a => a.isAvailable).length > 0 && (
          <View className="mt-auto flex-row flex-wrap gap-1">
            {facility.amenities
              .filter(a => a.isAvailable)
              .slice(0, 3)
              .map((amenity, i) => (
                <View
                  key={i}
                  className="rounded-full border border-[#00B0FF] bg-[#E6F7FF] px-2 py-0.5"
                >
                  <Text className="text-[10px] font-medium text-[#00B0FF]">
                    {amenity.name}
                  </Text>
                </View>
              ))}
            {facility.amenities.filter(a => a.isAvailable).length > 3 && (
              <View className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5">
                <Text className="text-[10px] font-medium text-[#969696]">
                  +{facility.amenities.filter(a => a.isAvailable).length - 3}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default React.memo(FacilityCardCarousel, (prev, next) =>
  prev.facility.id === next.facility.id &&
  prev.isSelected === next.isSelected &&
  prev.onPress === next.onPress
);
