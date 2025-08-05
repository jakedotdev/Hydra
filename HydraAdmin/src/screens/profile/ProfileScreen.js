import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
  ActivityIndicator,
  StatusBar,
  Alert,
  Platform,
  Modal,
  TextInput
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { useAuth } from '../../context/AdminAuthContext';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { doc, getDoc, updateDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { firestore } from '../../config/firebase';
import { getStorage } from 'firebase/storage';
import { PermissionsAndroid } from 'react-native';
import { getAuth } from 'firebase/auth';

const MAX_IMAGE_SIZE = 900000;

const AdminProfileScreen = ({ navigation }) => {
  const { user, signOut, refreshUserData } = useAuth();
  const [loading, setLoading] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState(user?.displayName || '');
  const [editProfileImage, setEditProfileImage] = useState(profileImage);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    loadProfileImage();
    setEditDisplayName(user?.displayName || '');
    setEditProfileImage(profileImage);
  }, [user, profileImage]);

  const loadProfileImage = async () => {
    try {
      if (!user?.uid) {
        console.log('No user UID available for profile image loading');
        return;
      }

      const adminDoc = await getDoc(doc(firestore, 'admins', user.uid));
      if (adminDoc.exists()) {
        const adminData = adminDoc.data();
        if (adminData.imageBase64) {
          setProfileImage(`data:image/jpeg;base64,${adminData.imageBase64}`);
          return;
        }
        if (adminData.photoURL) {
          setProfileImage(adminData.photoURL);
          return;
        }
      }

      const imageRef = storageRef(getStorage(), `admin_profile_images/${user.uid}`);
      const url = await getDownloadURL(imageRef);
      setProfileImage(url);
    } catch (error) {
      console.log('No profile image found:', error.message);
    }
  };

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'Hydra Admin needs access to your camera',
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

  const handleImagePick = async () => {
    try {
      const options = {
        mediaType: 'photo',
        quality: 0.5,
        includeBase64: true,
        maxWidth: 800,
        maxHeight: 800,
      };

      const result = await launchImageLibrary(options);
      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
        return;
      }

      if (result.assets?.[0]?.base64) {
        await processAndUploadImage(result.assets[0].base64);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image');
    }
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Camera permission required');
      return;
    }

    try {
      const options = {
        mediaType: 'photo',
        quality: 0.5,
        includeBase64: true,
        maxWidth: 800,
        maxHeight: 800,
        saveToPhotos: false,
      };

      const result = await launchCamera(options);
      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
        return;
      }

      if (result.assets?.[0]?.base64) {
        await processAndUploadImage(result.assets[0].base64);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const processAndUploadImage = async (base64Image) => {
    if (!base64Image) return;

    setLoading(true);
    try {
      if (base64Image.length > MAX_IMAGE_SIZE) {
        const retryOptions = {
          mediaType: 'photo',
          quality: 0.3,
          includeBase64: true,
          maxWidth: 600,
          maxHeight: 600,
        };

        const retryResult = await launchImageLibrary(retryOptions);
        if (retryResult.assets?.[0]?.base64) {
          await uploadImage(retryResult.assets[0].base64);
        }
      } else {
        await uploadImage(base64Image);
      }
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (base64Image) => {
    try {
      if (!user?.uid) {
        throw new Error('User not authenticated');
      }
      
      const photoURL = `admin_profile_images/${user.uid}`;

      await updateDoc(doc(firestore, 'admins', user.uid), {
        photoURL,
        imageBase64: base64Image,
        updatedAt: serverTimestamp(),
      });

      setProfileImage(`data:image/jpeg;base64,${base64Image}`);
      Alert.alert('Success', 'Profile image updated');
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image');
    }
  };

  const handleEditProfileImage = async () => {
    // Reuse your selectImage logic, but update editProfileImage state
    try {
      const options = {
        mediaType: 'photo',
        quality: 0.5,
        includeBase64: true,
        maxWidth: 800,
        maxHeight: 800,
      };
      const result = await launchImageLibrary(options);
      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert('Error', result.errorMessage);
        return;
      }
      if (result.assets?.[0]?.base64) {
        setEditProfileImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
      } else if (result.assets?.[0]?.uri) {
        setEditProfileImage(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const handleSaveProfile = async () => {
    setEditLoading(true);
    try {
      // Update displayName in both Firestore collections (admins and users) and Auth if needed
      if (editDisplayName && editDisplayName !== user?.displayName) {
        console.log('Updating admins displayName...');
        if (user.role === 'admin') {
          await updateDoc(doc(firestore, 'admins', user.uid), {
            displayName: editDisplayName,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(firestore, 'users', user.uid), {
            displayName: editDisplayName,
            updatedAt: serverTimestamp(),
          }, { merge: true });
        }
        // Update displayName in Firebase Auth
        console.log('Updating Firebase Auth displayName...');
        const authUser = getAuth().currentUser;
        if (authUser) {
          await updateProfile(authUser, { displayName: editDisplayName });
        } else {
          console.error('No Firebase Auth user found for updateProfile');
        }
      }
      // Update profile image if changed (reuse upload logic)
      if (editProfileImage && editProfileImage !== profileImage && editProfileImage.startsWith('data:image')) {
        // Extract base64
        const base64 = editProfileImage.split(',')[1];
        await uploadImage(base64);
      }
      await refreshUserData();
      setEditModalVisible(false);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Profile update error:', error);
      Alert.alert('Error', `Failed to update profile: ${error.message || error}`);
    } finally {
      setEditLoading(false);
    }
  };

  const selectImage = () => {
    Alert.alert(
      'Change Profile Image',
      'Choose an option',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Gallery', onPress: handleImagePick },
      ]
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              setLoading(true);
              await signOut();
              // Navigate to login screen after successful logout
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.error('[HYDRA-ADMIN] Logout error:', error);
              // Even if there's an error, clear user state and navigate
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const renderMenuItem = ({ icon, title, onPress, color = COLORS.adminPrimary, description = '' }) => (
    <TouchableOpacity 
      style={styles.menuItem} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.menuItemLeft}>
        <View style={[styles.menuIconContainer, { backgroundColor: color + '20' }]}>
          <Icon name={icon} size={24} color={color} />
        </View>
        <View style={styles.menuTextContainer}>
          <Text style={styles.menuTitle}>{title}</Text>
          {description && <Text style={styles.menuDescription}>{description}</Text>}
        </View>
      </View>
      <Icon name="chevron-right" size={24} color={COLORS.lightGray} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />

      <LinearGradient
        colors={[COLORS.adminPrimary, '#6BBF76']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Admin Profile</Text>
            <Text style={styles.headerSubtitle}>Manage your account and preferences</Text>
          </View>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => navigation.navigate('AdminSettings')}
          >
            <Icon name="cog-outline" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView}>
        <View style={styles.profileImageContainer}>
          {profileImage ? (
            <Image
              source={{ uri: profileImage }}
              style={styles.profileImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.defaultImage}>
              <Icon name="shield-account" size={48} color={COLORS.white} />
            </View>
          )}
          <TouchableOpacity
            style={styles.imageButton}
            onPress={selectImage}
          >
            <Icon name="camera-outline" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.profileInfo}>
          <Text style={styles.displayName}>{user?.displayName || 'Admin'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <Text style={styles.role}>Administrator</Text>
          <TouchableOpacity
            style={{ marginTop: 12, alignSelf: 'center', backgroundColor: COLORS.adminPrimary, paddingVertical: 6, paddingHorizontal: 18, borderRadius: 20, flexDirection: 'row', alignItems: 'center', minHeight: 32 }}
            onPress={() => setEditModalVisible(true)}
          >
            <Icon name="pencil" size={14} color={COLORS.white} />
            <Text style={{ fontSize: 13, color: 'white', marginLeft: 5, fontWeight: 'bold' }}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.menuContainer}>
          {renderMenuItem({
            icon: 'account-cog',
            title: 'Admin Settings',
            description: 'Configure app preferences and system settings',
            onPress: () => navigation.navigate('AdminSettings'),
            color: COLORS.adminPrimary,
          })}
          {renderMenuItem({
            icon: 'shield-lock',
            title: 'Permissions',
            description: 'Control access and security settings',
            onPress: () => navigation.navigate('AdminPermissions'),
            color: '#4ECDC4',
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          {renderMenuItem({
            icon: 'help-circle',
            title: 'Help Center',
            description: 'Find answers to common questions',
            onPress: () => navigation.navigate('AdminHelp'),
            color: '#45B7D1',
          })}
          {renderMenuItem({
            icon: 'email',
            title: 'Contact Support',
            description: 'Get help from our support team',
            onPress: () => navigation.navigate('AdminSupport'),
            color: '#96CEB4',
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          {renderMenuItem({
            icon: 'information',
            title: 'App Info',
            description: 'Version and system information',
            onPress: () => navigation.navigate('AdminAppInfo'),
            color: '#FFD166',
          })}
          {renderMenuItem({
            icon: 'file-document',
            title: 'Terms & Privacy',
            description: 'Legal information and policies',
            onPress: () => navigation.navigate('AdminTerms'),
            color: '#A78BFA',
          })}
        </View>

        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <Icon name="logout" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' }}>
          <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 24, width: '85%', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Edit Profile</Text>
            <TouchableOpacity onPress={handleEditProfileImage} style={{ marginBottom: 16 }}>
              {editProfileImage ? (
                <Image source={{ uri: editProfileImage }} style={{ width: 80, height: 80, borderRadius: 40 }} />
              ) : (
                <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center' }}>
                  <Icon name="account" size={40} color={COLORS.gray} />
                </View>
              )}
              <Text style={{ color: COLORS.adminPrimary, marginTop: 8 }}>Change Photo</Text>
            </TouchableOpacity>
            <TextInput
              style={{ borderWidth: 1, borderColor: COLORS.gray, borderRadius: 8, padding: 8, width: '100%', marginBottom: 16 }}
              value={editDisplayName}
              onChangeText={setEditDisplayName}
              placeholder="Display Name"
              editable={!editLoading}
            />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: COLORS.adminPrimary, padding: 12, borderRadius: 8, alignItems: 'center', marginRight: 8 }}
                onPress={handleSaveProfile}
                disabled={editLoading}
              >
                <Text style={{ color: 'white', fontWeight: 'bold' }}>{editLoading ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: COLORS.lightGray, padding: 12, borderRadius: 8, alignItems: 'center', marginLeft: 8 }}
                onPress={() => setEditModalVisible(false)}
                disabled={editLoading}
              >
                <Text style={{ color: COLORS.textPrimary, fontWeight: 'bold' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.lightBackground,
  },
  headerGradient: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight / 2 : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding,
    marginTop: 0,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    ...FONTS.h1,
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    ...FONTS.body2,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
    fontSize: 15,
    letterSpacing: 0.2,
  },
  headerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  profileImageContainer: {
    alignItems: 'center',
    marginVertical: 20,
    position: 'relative',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  defaultImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  imageButton: {
    position: 'absolute',
    bottom: 0,
    right: '35%',
    backgroundColor: COLORS.adminPrimary,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  profileInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  displayName: {
    fontSize: 24,
    fontFamily: FONTS.bold,
    color: COLORS.black,
    marginBottom: 6,
  },
  email: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    marginBottom: 4,
  },
  role: {
    fontSize: 12,
    fontFamily: FONTS.medium,
    color: COLORS.adminPrimary,
    marginTop: 2,
  },
  menuContainer: {
    marginVertical: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: 12,
    marginHorizontal: 8,
    marginVertical: 4,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    minHeight: 80,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-start',
  },
  menuIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  menuTextContainer: {
    flex: 1,
    marginRight: SIZES.base * 2,
  },
  menuTitle: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: 4,
  },
  menuDescription: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.gray,
    lineHeight: 16,
    flexShrink: 1,
  },
  section: {
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginVertical: 12,
    marginHorizontal: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 12,
    margin: 16,
    borderWidth: 1,
    borderColor: COLORS.error + '20',
  },
  logoutText: {
    fontSize: 16,
    fontFamily: FONTS.semiBold,
    color: COLORS.error,
    marginLeft: 8,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
});

export default AdminProfileScreen;