import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

interface SocialCardProps {
  icon: React.ReactNode | ImageSourcePropType;
  onPress: () => void;
  style?: ViewStyle;
  iconSize?: number;
}

const SocialCard: React.FC<SocialCardProps> = ({ icon, onPress, style, iconSize = 32 }) => {
  const renderIcon = () => {
    // Check if icon is an image source (object with uri, require(), etc.)
    if (typeof icon === 'object' && icon !== null && !React.isValidElement(icon)) {
      return (
        <Image 
          source={icon as ImageSourcePropType} 
          style={[styles.iconImage, { width: iconSize, height: iconSize }]}
          resizeMode="contain"
        />
      );
    }
    // Otherwise, treat as React component (icon library)
    return icon;
  };

  return (
    <TouchableOpacity 
      style={[styles.card, style]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      {renderIcon()}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 94,
    height: 82,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5, // Android shadow
  },
  iconImage: {
    borderRadius: 4,
  },
});

export default SocialCard;