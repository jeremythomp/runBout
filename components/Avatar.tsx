import { useIsFacility } from '@/stores/userStore';
import { getUserInitials } from '@/utils/userHelpers';
import { FirebaseAuthTypes, getAuth } from '@react-native-firebase/auth';
import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';

interface AvatarProps {
  size?: number;
  textSize?: number;
  backgroundColor?: string;
  textColor?: string;
  borderRadius?: number;
  user?: FirebaseAuthTypes.User | null;
  forceRefresh?: boolean; // Add this prop to force refresh
}

export default function Avatar({
  size = 128,
  textSize = 32,
  backgroundColor,
  textColor = 'white',
  borderRadius,
  user: propUser,
  forceRefresh = false,
}: AvatarProps) {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(propUser || null);
  const [imageError, setImageError] = useState(false);
  const [imageKey, setImageKey] = useState(0); // Add key to force image refresh
  const isFacility = useIsFacility();
  
  // Use black background for facilities, blue for individuals (unless explicitly overridden)
  const resolvedBackgroundColor = backgroundColor ?? (isFacility ? '#000000' : '#00B0FF');

  useEffect(() => {
    if (!propUser) {
      const auth = getAuth();
      setUser(auth.currentUser);
    }
  }, [propUser]);

  // Force refresh when forceRefresh prop changes
  useEffect(() => {
    if (forceRefresh) {
      setImageError(false);
      setImageKey(prev => prev + 1);
      // Refresh user data
      const auth = getAuth();
      setUser(auth.currentUser);
    }
  }, [forceRefresh]);

  const avatarSize = {
    width: size,
    height: size,
  };

  const radius = borderRadius !== undefined ? borderRadius : size / 2;

  // If user has a photo and image hasn't errored, show photo
  if (user?.photoURL && !imageError) {
    return (
      <Image
        key={imageKey} // Force refresh when key changes
        source={{ uri: user.photoURL }}
        style={[
          avatarSize,
          {
            borderRadius: radius,
          },
        ]}
        onError={() => setImageError(true)}
      />
    );
  }

  // Fallback to initials
  const initials = getUserInitials(user);

  return (
    <View
      style={[
        avatarSize,
        {
          borderRadius: radius,
          backgroundColor: resolvedBackgroundColor,
          justifyContent: 'center',
          alignItems: 'center',
        },
      ]}
    >
      <Text
        style={{
          fontSize: textSize,
          fontWeight: 'bold',
          color: textColor,
        }}
      >
        {initials}
      </Text>
    </View>
  );
} 