import { getAuth, updateProfile } from '@react-native-firebase/auth';
import { getDownloadURL, getStorage, ref, uploadBytes } from '@react-native-firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export class ImageUploadService {
  private storage = getStorage();

  /**
   * Request media library permissions
   */
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return status === 'granted';
    }
    return true;
  }

  /**
   * Pick an image from the device gallery
   */
  async pickImage(): Promise<ImagePicker.ImagePickerResult | null> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Media library permission is required to upload images');
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1], // Square aspect ratio for profile pictures
        quality: 0.8,
        base64: false,
      });

      return result;
    } catch (error) {
      console.error('Error picking image:', error);
      throw error;
    }
  }

  /**
   * Upload an image to Firebase Storage
   */
  async uploadImage(uri: string, path: string): Promise<string> {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No authenticated user found');
      }

      // Create a reference to the file in Firebase Storage
      const imageRef = ref(this.storage, `${path}/${user.uid}_${Date.now()}.jpg`);

      // Fetch the image as a blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // Upload the image
      const snapshot = await uploadBytes(imageRef, blob);
      
      // Get the download URL
      const downloadURL = await getDownloadURL(snapshot.ref);
      
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  }

  /**
   * Upload profile picture and update user profile
   */
  async uploadProfilePicture(uri: string): Promise<string> {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No authenticated user found');
      }

      // Upload the image to Firebase Storage
      const downloadURL = await this.uploadImage(uri, 'profile-pictures');

      // Update the user's profile with the new photo URL
      await updateProfile(user, {
        photoURL: downloadURL,
      });

      return downloadURL;
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      throw error;
    }
  }
}

export default new ImageUploadService(); 