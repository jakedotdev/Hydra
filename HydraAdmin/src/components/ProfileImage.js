import React, { useState, useEffect } from 'react';
import {
  View,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  PermissionsAndroid,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES } from '../constants/theme';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { firestore, auth } from '../config/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';

// Maximum size for Firestore document (1MB - some overhead)
const MAX_IMAGE_SIZE = 900000; // ~900KB to leave room for other data

const ProfileImage = ({
  userId,
  imageUrl,
  imageBase64,
  size = 'medium',
  customSize,
  editable = false,
  onImageChange,
  style
}) => {
  // If we have a base64 image, use it with the data URL format
  const initialImage = imageBase64
    ? `data:image/jpeg;base64,${String(imageBase64)}`
    : imageUrl ? String(imageUrl) : null;
  const [image, setImage] = useState(initialImage);
  const [loading, setLoading] = useState(false);

  // Update image when imageBase64 or imageUrl props change
  useEffect(() => {
    if (imageBase64) {
      setImage(`data:image/jpeg;base64,${String(imageBase64)}`);
    } else if (imageUrl) {
      setImage(String(imageUrl));
    } else {
      setImage(null);
    }
  }, [imageBase64, imageUrl]);

  // Get image size based on size prop
  const getImageSize = () => {
    const sizes = {
      small: 60,
      medium: 100,
      large: 200,
      custom: customSize || 100
    };

    const sizeValue = sizes[size] || sizes.medium;
    return {
      width: sizeValue,
      height: sizeValue,
      borderRadius: sizeValue / 2
    };
  };

  // Request camera permission (Android only)
  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'Hydra needs access to your camera to take profile photos',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  // Handle image selection
  const selectImage = () => {
    if (!editable) return;

    const options = [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Take Photo',
        onPress: takePhoto,
      },
      {
        text: 'Choose from Gallery',
        onPress: chooseFromGallery,
      },
    ];

    // Add remove option if there's an existing image
    if (image) {
      options.splice(1, 0, {
        text: 'Remove Image',
        onPress: removeImage,
        style: 'destructive',
      });
    }

    Alert.alert(
      'Change Profile Image',
      'Choose an option',
      options,
    );
  };

  // Remove current image
  const removeImage = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      // Remove image from Firestore
      await updateDoc(doc(firestore, 'users', userId), {
        photoURL: null,
        imageBase64: null,
      });

      // Update auth profile
      await auth.currentUser.updateProfile({
        photoURL: null,
      });

      // Clear local state
      setImage(null);

      // Call onImageChange callback if provided
      if (onImageChange) {
        onImageChange(null);
      }
    } catch (error) {
      console.error('Error removing image:', error);
      Alert.alert('Error', 'Failed to remove image');
    } finally {
      setLoading(false);
    }
  };

  // Take photo with camera
  const takePhoto = async () => {
    const hasPermission = await requestCameraPermission();

    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Camera permission is required to take photos');
      return;
    }

    const options = {
      mediaType: 'photo',
      quality: 0.5,
      includeBase64: true,
      maxWidth: 800,
      maxHeight: 800,
      saveToPhotos: false,
    };

    try {
      const result = await launchCamera(options);

      if (result.didCancel) return;

      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
        return;
      }

      if (result.assets && result.assets.length > 0) {
        uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  // Choose image from gallery
  const chooseFromGallery = async () => {
    const options = {
      mediaType: 'photo',
      quality: 0.5,
      includeBase64: true,
      maxWidth: 800,
      maxHeight: 800,
    };

    try {
      const result = await launchImageLibrary(options);

      if (result.didCancel) return;

      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
        return;
      }

      if (result.assets && result.assets.length > 0) {
        uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Error choosing image:', error);
      Alert.alert('Error', 'Failed to choose image');
    }
  };

  // Upload image to Firestore
  const uploadImage = async (imageAsset) => {
    if (!userId) return;

    setLoading(true);
    try {
      // Check if image is too large
      if (imageAsset.fileSize > MAX_IMAGE_SIZE) {
        Alert.alert('Error', 'Image is too large. Please choose a smaller image.');
        return;
      }

      // Get base64 data
      const base64Data = imageAsset.base64;
      if (!base64Data) {
        throw new Error('No image data received');
      }

      // Create data URL
      const dataUrl = `data:image/jpeg;base64,${base64Data}`;

      // Update Firestore document
      await updateDoc(doc(firestore, 'users', userId), {
        photoURL: dataUrl,
        imageBase64: base64Data,
        updatedAt: serverTimestamp(),
      });

      // Update auth profile
      await auth.currentUser.updateProfile({
        photoURL: dataUrl,
      });

      // Update local state
      setImage(dataUrl);

      // Call onImageChange callback if provided
      if (onImageChange) {
        onImageChange(dataUrl);
      }
    } catch (error) {
      console.error('Error uploading image:', error);
    } finally {
      setLoading(false);
    }
  };

  const imageSize = getImageSize();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          width: imageSize.width,
          height: imageSize.height,
          borderRadius: imageSize.borderRadius,
        },
        style
      ]}
      onPress={selectImage}
      disabled={!editable || loading}
    >
      {loading ? (
        <ActivityIndicator size="large" color={COLORS.white} />
      ) : image ? (
        <Image
          source={{ uri: image }}
          style={[
            styles.image,
            {
              width: imageSize.width,
              height: imageSize.height,
              borderRadius: imageSize.borderRadius,
            }
          ]}
        />
      ) : (
        <View style={[
          styles.placeholder,
          {
            width: imageSize.width,
            height: imageSize.height,
            borderRadius: imageSize.borderRadius,
          }
        ]}>
          <Icon name="account" size={imageSize.width * 0.4} color={COLORS.white} />
        </View>
      )}
      {editable && !loading && (
        <View style={styles.editIconContainer}>
          <Icon name="camera" size={20} color={COLORS.white} />
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
});

export default ProfileImage; 