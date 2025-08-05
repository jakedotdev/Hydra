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
import { updatePlantSettings, getPlantSettings } from '../services/databaseService';
import { useAuth } from '../context/AuthContext';
import PlantIcon from './PlantIcon';

// Maximum size for Firestore document (1MB - some overhead)
const MAX_IMAGE_SIZE = 900000; // ~900KB to leave room for other data

const PlantImage = ({
  plantId,
  imageUrl,
  imageBase64,
  plantType = 'default',
  size = 'medium',
  customSize,
  editable = false,
  onImageChange,
  style
}) => {
  const { user } = useAuth();
  // If we have a base64 image, use it with the data URL format
  const initialImage = imageBase64
    ? `data:image/jpeg;base64,${imageBase64}`
    : imageUrl;
  const [image, setImage] = useState(initialImage);
  const [loading, setLoading] = useState(false);

  // Update image when imageBase64 or imageUrl props change
  useEffect(() => {
    if (imageBase64) {
      setImage(`data:image/jpeg;base64,${imageBase64}`);
    } else if (imageUrl) {
      setImage(imageUrl);
    } else {
      setImage(null);
    }
  }, [imageBase64, imageUrl]);

  // Load image from Firestore when component mounts
  useEffect(() => {
    const loadPlantImage = async () => {
      if (!user || !plantId) {
        console.log('Skipping image load - missing user or plantId');
        return;
      }

      // Only load from Firestore if we don't have a local image
      if (!imageBase64 && !imageUrl) {
        try {
          console.log('Loading plant image for:', { userId: user.uid, plantId });
          const settings = await getPlantSettings(user.uid, plantId);
          
          if (settings?.imageBase64) {
            console.log('Found plant image in settings');
            // Set image with data URL format
            setImage(`data:image/jpeg;base64,${settings.imageBase64}`);
          } else {
            console.log('No plant image found in settings');
            setImage(null);
          }
        } catch (error) {
          console.error('Error loading plant image:', error);
          setImage(null);
        }
      }
    };

    loadPlantImage();
  }, [user, plantId]);

  // Get image size based on size prop
  const getImageSize = () => {
    switch (size) {
      case 'small':
        return { width: 60, height: 60, borderRadius: 30 };
      case 'medium':
        return { width: 100, height: 100, borderRadius: 50 };
      case 'large':
        return { width: 200, height: 200, borderRadius: 100 };
      case 'custom':
        return { width: customSize, height: customSize, borderRadius: customSize / 2 };
      default:
        return { width: 100, height: 100, borderRadius: 50 };
    }
  };

  // Request camera permission (Android only)
  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'Hydra needs access to your camera to take plant photos',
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
      'Change Plant Image',
      'Choose an option',
      options,
    );
  };

  // Remove current image
  const removeImage = async () => {
    if (!user || !plantId) {
      Alert.alert('Error', 'Unable to remove image');
      return;
    }

    setLoading(true);

    try {
      // Remove image from Firestore by setting imageBase64 to null
      await updatePlantSettings(user.uid, plantId, {
        imageBase64: null,
      });

      // Clear local state
      setImage(null);

      // Call onImageChange callback if provided
      if (onImageChange) {
        onImageChange(null);
      }

      Alert.alert('Success', 'Plant image removed successfully');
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
      quality: 0.5, // Start with lower quality
      includeBase64: true,
      maxWidth: 800,
      maxHeight: 800,
      saveToPhotos: false,
    };

    try {
      const result = await launchCamera(options);

      if (result.didCancel) {
        return;
      }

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
      quality: 0.5, // Start with lower quality
      includeBase64: true,
      maxWidth: 800,
      maxHeight: 800,
    };

    try {
      const result = await launchImageLibrary(options);

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
        return;
      }

      if (result.assets && result.assets.length > 0) {
        uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Error selecting image:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  // Upload image to Firestore
  const uploadImage = async (imageAsset) => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to upload images');
      return;
    }

    setLoading(true);

    try {
      const base64Image = imageAsset.base64;

      if (!base64Image) {
        throw new Error('Failed to get image data');
      }

      // Check if image is too large
      if (base64Image.length > MAX_IMAGE_SIZE) {
        // Try again with lower quality
        const retryOptions = {
          mediaType: 'photo',
          quality: 0.3,
          includeBase64: true,
          maxWidth: 600,
          maxHeight: 600,
        };

        const retryResult = await launchImageLibrary(retryOptions);
        if (retryResult.assets && retryResult.assets.length > 0) {
          const retryBase64 = retryResult.assets[0].base64;
          if (!retryBase64 || retryBase64.length > MAX_IMAGE_SIZE) {
            throw new Error('Image is too large even after compression');
          }
          await updatePlantSettings(user.uid, plantId, {
            imageBase64: retryBase64,
          });
          setImage(`data:image/jpeg;base64,${retryBase64}`);
          if (onImageChange) {
            onImageChange(retryBase64);
          }
        }
      } else {
        // Image is small enough, upload directly
        await updatePlantSettings(user.uid, plantId, {
          imageBase64: base64Image,
        });
        setImage(`data:image/jpeg;base64,${base64Image}`);
        if (onImageChange) {
          onImageChange(base64Image);
        }
      }

      Alert.alert('Success', 'Plant image updated successfully');
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image. Image may be too large.');
    } finally {
      setLoading(false);
    }
  };

  const imageSize = getImageSize();

  if (loading) {
    return (
      <View style={[styles.container, imageSize, style]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (image) {
    return (
      <TouchableOpacity
        onPress={selectImage}
        style={[styles.container, imageSize, style]}
      >
        <Image
          source={{ uri: image }}
          style={[styles.image, imageSize]}
          resizeMode="cover"
        />
        {editable && (
          <View style={styles.editOverlay}>
            <Icon name="camera" size={24} color={COLORS.white} />
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={selectImage}
      style={[styles.container, imageSize, style]}
    >
      <PlantIcon size={imageSize.width * 0.6} color={COLORS.primary} />
      {editable && (
        <View style={styles.editOverlay}>
          <Icon name="camera" size={24} color={COLORS.white} />
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  editOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: SIZES.base,
    alignItems: 'center',
  },
});

export default PlantImage;
