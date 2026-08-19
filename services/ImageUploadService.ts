import { getAuth } from '@react-native-firebase/auth';
import {
  getDownloadURL,
  getStorage,
  putFile,
  ref,
} from '@react-native-firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export class ImageUploadService {
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return status === 'granted';
    }
    return true;
  }

  async pickImage(options?: {
    aspect?: [number, number];
    quality?: number;
  }): Promise<ImagePicker.ImagePickerResult | null> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Media library permission is required to upload images');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: options?.aspect ?? [1, 1],
        quality: options?.quality ?? 0.8,
        base64: false,
      });

      return result;
    } catch (error) {
      console.error('Error picking image:', error);
      throw error;
    }
  }

  async uploadImage(uri: string, path: string): Promise<string> {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No authenticated user found');
      }

      // Force-refresh token so Storage rules see the latest custom claims.
      await user.getIdToken(true);

      const storage = getStorage();
      const storageRef = ref(storage, `${path}/${user.uid}_${Date.now()}.jpg`);
      await putFile(storageRef, uri);
      const downloadURL = await getDownloadURL(storageRef);

      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  }
}

export default new ImageUploadService();
