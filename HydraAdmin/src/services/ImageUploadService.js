import { Alert } from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import RNFS from 'react-native-fs';

class ImageUploadService {
  /**
   * Show image picker options and handle image selection
   */
  static async pickImage() {
    return new Promise((resolve, reject) => {
      Alert.alert(
        'Select Image',
        'Choose an option to add an image',
        [
          {
            text: 'Camera',
            onPress: () => this.openCamera(resolve, reject)
          },
          {
            text: 'Photo Library',
            onPress: () => this.openImageLibrary(resolve, reject)
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => reject(new Error('User cancelled'))
          }
        ]
      );
    });
  }

  /**
   * Open camera to take a photo
   */
  static openCamera(resolve, reject) {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
      storageOptions: {
        skipBackup: true,
        path: 'images',
      },
    };

    launchCamera(options, (response) => {
      this.handleImageResponse(response, resolve, reject);
    });
  }

  /**
   * Open image library to select a photo
   */
  static openImageLibrary(resolve, reject) {
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
      selectionLimit: 1,
    };

    launchImageLibrary(options, (response) => {
      this.handleImageResponse(response, resolve, reject);
    });
  }

  /**
   * Handle image picker response
   */
  static handleImageResponse(response, resolve, reject) {
    if (response.didCancel) {
      reject(new Error('User cancelled image selection'));
      return;
    }

    if (response.errorMessage) {
      reject(new Error(`Image picker error: ${response.errorMessage}`));
      return;
    }

    if (response.assets && response.assets.length > 0) {
      const asset = response.assets[0];
      
      // Validate image
      if (!this.validateImage(asset)) {
        reject(new Error('Invalid image. Please select a valid image file.'));
        return;
      }

      resolve({
        uri: asset.uri,
        name: asset.fileName || `soil_image_${Date.now()}.jpg`,
        type: asset.type || 'image/jpeg',
        size: asset.fileSize || 0,
        width: asset.width || 0,
        height: asset.height || 0
      });
    } else {
      reject(new Error('No image selected'));
    }
  }

  /**
   * Validate selected image
   */
  static validateImage(asset) {
    // Check file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (asset.fileSize && asset.fileSize > maxSize) {
      Alert.alert('File Too Large', 'Please select an image smaller than 5MB');
      return false;
    }

    // Check file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (asset.type && !validTypes.includes(asset.type.toLowerCase())) {
      Alert.alert('Invalid File Type', 'Please select a JPEG, PNG, or WebP image');
      return false;
    }

    return true;
  }

  /**
   * Save image to local storage (for offline use)
   */
  static async saveImageLocally(imageUri, fileName) {
    try {
      const documentsPath = RNFS.DocumentDirectoryPath;
      const imagesDir = `${documentsPath}/images`;
      
      // Create images directory if it doesn't exist
      const dirExists = await RNFS.exists(imagesDir);
      if (!dirExists) {
        await RNFS.mkdir(imagesDir);
      }

      const localPath = `${imagesDir}/${fileName}`;
      
      // Copy image to local storage
      await RNFS.copyFile(imageUri, localPath);
      
      return localPath;
    } catch (error) {
      console.error('[IMAGE-UPLOAD] Error saving image locally:', error);
      throw new Error('Failed to save image locally');
    }
  }

  /**
   * Delete local image
   */
  static async deleteLocalImage(imagePath) {
    try {
      const exists = await RNFS.exists(imagePath);
      if (exists) {
        await RNFS.unlink(imagePath);
      }
    } catch (error) {
      console.error('[IMAGE-UPLOAD] Error deleting local image:', error);
    }
  }

  /**
   * Get image info
   */
  static async getImageInfo(imagePath) {
    try {
      const exists = await RNFS.exists(imagePath);
      if (!exists) {
        return null;
      }

      const stat = await RNFS.stat(imagePath);
      return {
        path: imagePath,
        size: stat.size,
        exists: true,
        lastModified: stat.mtime
      };
    } catch (error) {
      console.error('[IMAGE-UPLOAD] Error getting image info:', error);
      return null;
    }
  }

  /**
   * Compress image (basic compression by reducing quality)
   */
  static getCompressedImageOptions(quality = 0.7) {
    return {
      mediaType: 'photo',
      quality: quality,
      maxWidth: 800,
      maxHeight: 800,
      includeBase64: false,
    };
  }
}

export default ImageUploadService;
