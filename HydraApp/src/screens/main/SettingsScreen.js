import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
  PermissionsAndroid,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { updateUserProfile, updateUserEmail, updateUserPassword } from '../../services/databaseService';
import { resetPassword } from '../../services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import Geolocation from '@react-native-community/geolocation';
import * as FileSystem from 'react-native-fs';
import { validatePassword, validateEmail, validateDisplayName } from '../../utils/validationUtils';
import { getAuth, EmailAuthProvider, reauthenticateWithCredential, updateEmail as firebaseUpdateEmail, sendEmailVerification } from 'firebase/auth';
import LinearGradient from 'react-native-linear-gradient';

const SettingsScreen = ({ navigation }) => {
  const { user, userProfile, updateUserProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [settings, setSettings] = useState({
    manualWatering: userProfile?.settings?.manualWatering ?? false,
    automaticWatering: userProfile?.settings?.automaticWatering ?? false,
  });
  const [isOnline, setIsOnline] = useState(true);
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [validationErrors, setValidationErrors] = useState({
    displayName: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const auth = getAuth();
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [hashedPassword, setHashedPassword] = useState('');
  const [passwordLength, setPasswordLength] = useState(0);

  // Initialize component
  useEffect(() => {
    const initialize = async () => {
      try {
        if (user && userProfile) {
          setIsInitialized(true);
        }
      } catch (error) {
        console.error('Initialization error:', error);
      }
    };

    initialize();
  }, [user, userProfile]);

  // Monitor network status
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  // Add useEffect to get the hashed password when component mounts
  useEffect(() => {
    const getHashedPassword = async () => {
      if (!user) return;
      
      try {
        // Get the current user's password hash from Firebase Auth
        const currentUser = auth.currentUser;
        if (currentUser) {
          // Get the last 4 characters of the password hash for display
          const passwordHash = currentUser.providerData[0].providerId;
          setHashedPassword(passwordHash);
        }
      } catch (error) {
        console.error('Error getting password hash:', error);
      }
    };

    getHashedPassword();
  }, [user]);

  // Add useEffect to get the password length when component mounts
  useEffect(() => {
    const getPasswordInfo = async () => {
      if (!user) return;
      
      try {
        // Since we can't get the actual password, we'll show a representation
        // based on the user's authentication method
        const currentUser = auth.currentUser;
        if (currentUser) {
          // For email/password users, we'll show a standard length
          // This is just a visual representation
          setPasswordLength(8); // Assuming minimum password length
        }
      } catch (error) {
        console.error('Error getting password info:', error);
      }
    };

    getPasswordInfo();
  }, [user]);

  // Show loading state while initializing
  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show error state if user is not authenticated
  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={48} color={COLORS.danger} />
          <Text style={styles.errorText}>Please sign in to access settings</Text>
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Check location permission
  const checkLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'Hydra needs access to your location to provide location-based features.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    } else {
      return new Promise((resolve) => {
        Geolocation.requestAuthorization(() => {
          resolve(true);
        }, (error) => {
          console.warn(error);
          resolve(false);
        });
      });
    }
  };

  // Save settings to Firestore and local storage
  const saveSettings = async (newSettings) => {
    try {
      setLoading(true);
      
      // Update Firestore
      const updatedProfile = {
        ...userProfile,
        settings: {
          ...userProfile?.settings,
          manualWatering: newSettings.manualWatering,
          automaticWatering: newSettings.automaticWatering,
        },
      };

      await updateUserProfile(user.uid, updatedProfile);
      updateUserProfile(updatedProfile);

      // Save to AsyncStorage for persistence
      await AsyncStorage.setItem('appSettings', JSON.stringify(newSettings));

      // Handle location services
      if (newSettings.locationServices) {
        const hasPermission = await checkLocationPermission();
        if (!hasPermission) {
          Alert.alert(
            'Permission Required',
            'Please enable location services in your device settings to use location-based features.'
          );
          setSettings(prev => ({ ...prev, locationServices: false }));
          return;
        }
      }

      Alert.alert('Success', 'Settings updated successfully');
    } catch (error) {
      console.error('Update settings error:', error);
      Alert.alert('Error', 'Failed to update settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle setting changes
  const handleSettingChange = async (setting, value) => {
    const newSettings = { ...settings, [setting]: value };
    
    // If enabling one watering mode, disable the other
    if (setting === 'manualWatering' && value) {
      newSettings.automaticWatering = false;
    } else if (setting === 'automaticWatering' && value) {
      newSettings.manualWatering = false;
    }
    
    setSettings(newSettings);
    await saveSettings(newSettings);
  };

  // Clear app cache
  const handleClearCache = async () => {
    Alert.alert(
      'Clear Cache',
      'Are you sure you want to clear the app cache? This will remove temporary files and data.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear',
          onPress: async () => {
            try {
              setLoading(true);
              
              // Clear AsyncStorage
              await AsyncStorage.clear();
              
              // Clear image cache
              const imageCacheDir = `${FileSystem.CachesDirectoryPath}/images`;
              await FileSystem.unlink(imageCacheDir).catch(() => {});
              
              // Clear other cache directories
              const cacheDirs = [
                FileSystem.CachesDirectoryPath,
                FileSystem.DocumentDirectoryPath + '/cache',
              ];
              
              for (const dir of cacheDirs) {
                try {
                  const files = await FileSystem.readDir(dir);
                  for (const file of files) {
                    if (file.isFile()) {
                      await FileSystem.unlink(file.path);
                    }
                  }
                } catch (error) {
                  console.error(`Error clearing cache directory ${dir}:`, error);
                }
              }

              // Reload app settings
              const savedSettings = await AsyncStorage.getItem('appSettings');
              if (savedSettings) {
                setSettings(JSON.parse(savedSettings));
              }

              Alert.alert('Success', 'Cache cleared successfully');
            } catch (error) {
              console.error('Clear cache error:', error);
              Alert.alert('Error', 'Failed to clear cache. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // Handle account settings changes
  const handleAccountChange = (field, value) => {
    setValidationErrors(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Validate display name
  const validateDisplayNameField = () => {
    const validation = validateDisplayName(displayName);
    setValidationErrors(prev => ({
      ...prev,
      displayName: validation.isValid ? '' : validation.error,
    }));
    return validation.isValid;
  };

  // Validate email
  const validateEmailField = () => {
    const isValid = validateEmail(newEmail);
    setValidationErrors(prev => ({
      ...prev,
      email: isValid ? '' : 'Please enter a valid email address',
    }));
    return isValid;
  };

  // Update profile with validation
  const updateProfileInfo = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to update your profile');
      return;
    }

    if (!displayName || displayName.trim() === '') {
      Alert.alert('Error', 'Please enter a display name');
      return;
    }

    try {
      setLoading(true);
      const profileData = {
        displayName: displayName.trim(),
        updatedAt: new Date().toISOString()
      };
      await updateUserProfile(profileData);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      console.error('Update profile error:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Send verification email
  const handleSendVerificationEmail = async () => {
    try {
      setLoading(true);
      await sendEmailVerification(auth.currentUser);
      Alert.alert(
        'Verification Email Sent',
        'Please check your email and click the verification link. After verifying, return here to update your email.',
        [
          {
            text: 'OK',
            onPress: async () => {
              // Refresh the auth state
              try {
                await auth.currentUser.reload();
              } catch (reloadError) {
                console.error('Error reloading user:', reloadError);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Send verification email error:', error);
      let errorMessage = 'Failed to send verification email. Please try again.';
      
      if (error.message.includes('wait')) {
        errorMessage = error.message;
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many attempts. Please wait a few minutes before trying again.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Add a new function to handle the actual email update after verification
  const handleVerifiedEmailUpdate = async () => {
    try {
      setLoading(true);
      setAuthError('');

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, authPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);

      // Update email
      await firebaseUpdateEmail(auth.currentUser, newEmail, authPassword);
      
      Alert.alert('Success', 'Email updated successfully');
      setShowAuthModal(false);
      setAuthPassword('');
    } catch (error) {
      console.error('Update email error:', error);
      if (error.code === 'auth/wrong-password') {
        setAuthError('Incorrect password');
      } else if (error.code === 'auth/requires-recent-login') {
        setAuthError('Please sign out and sign in again to update your email');
      } else if (error.code === 'auth/email-already-in-use') {
        setAuthError('This email is already in use by another account');
      } else if (error.code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address');
      } else if (error.code === 'auth/operation-not-allowed') {
        setAuthError('Please verify your email first by clicking the link in your inbox');
      } else {
        setAuthError('Failed to update email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Modify the checkEmailVerification function to be more robust
  const checkEmailVerification = async () => {
    try {
      await auth.currentUser.reload();
      
      // Check if the new email is verified
      const isVerified = auth.currentUser.emailVerified;
      console.log('Email verification status:', isVerified);
      
      if (!isVerified) {
        // If not verified, try to send verification email again
        await sendEmailVerification(auth.currentUser);
        setAuthError('Please check your email and click the verification link');
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error checking email verification:', error);
      setAuthError('Error checking verification status. Please try again.');
      return false;
    }
  };

  // Handle email update after authentication
  const handleEmailUpdate = async () => {
    if (!authPassword) {
      setAuthError('Please enter your current password');
      return;
    }

    try {
      setLoading(true);
      setAuthError('');

      // First, send verification email to the new email address
      await sendEmailVerification(auth.currentUser);
      
      // Show success message and instructions
      Alert.alert(
        'Verification Email Sent',
        'Please check your new email address and click the verification link. After verifying, you can update your email.',
        [
          {
            text: 'OK',
            onPress: () => {
              setShowAuthModal(false);
              setAuthPassword('');
            }
          }
        ]
      );
    } catch (error) {
      console.error('Update email error:', error);
      if (error.code === 'auth/wrong-password') {
        setAuthError('Incorrect password');
      } else if (error.code === 'auth/requires-recent-login') {
        setAuthError('Please sign out and sign in again to update your email');
      } else if (error.code === 'auth/email-already-in-use') {
        setAuthError('This email is already in use by another account');
      } else if (error.code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address');
      } else {
        setAuthError('Failed to send verification email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Password validation
  const validatePassword = (password) => {
    const errors = [];
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
    return errors;
  };

  // Update password with enhanced validation
  const handlePasswordChange = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to update your password');
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all password fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    // Validate new password
    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) {
      Alert.alert('Error', passwordErrors.join('\n'));
      return;
    }

    try {
      setLoading(true);
      
      // First reauthenticate the user
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      
      // Then update the password
      await updateUserPassword(currentPassword, newPassword);
      
      Alert.alert('Success', 'Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Update password error:', error);
      let errorMessage = 'Failed to update password. Please try again.';
      
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'Current password is incorrect';
      } else if (error.code === 'auth/requires-recent-login') {
        errorMessage = 'Please sign out and sign in again to update your password';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Please use a stronger password';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Current password is incorrect';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Update the handleForgotPassword function
  const handleForgotPassword = async () => {
    if (!user?.email) {
      Alert.alert('Error', 'No email address found for your account');
      return;
    }

    try {
      setLoading(true);
      await resetPassword(user.email);
      setResetEmailSent(true);
    } catch (error) {
      console.error('Reset password error:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to send password reset email. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Add a function to close the modal
  const handleCloseForgotPasswordModal = () => {
    setShowForgotPasswordModal(false);
    setResetEmailSent(false);
  };

  // Update the getMaskedPassword function to show a visual representation
  const getMaskedPassword = () => {
    // Show a visual representation of the password length
    return '•'.repeat(passwordLength);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
      
      <LinearGradient
        colors={COLORS.gradientPrimary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView}>
        {/* Account Settings Section */}
        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <Text style={[styles.sectionTitle, { color: COLORS.textPrimary }]}>Account Settings</Text>
          
          {/* Display Name */}
          <View style={styles.settingItem}>
            <View style={styles.inputContainer}>
              <Text style={[styles.settingText, { color: COLORS.textPrimary }]}>Display Name</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={[styles.input, validationErrors.displayName && styles.inputError]}
                  value={displayName}
                  onChangeText={(text) => {
                    setDisplayName(text);
                    setValidationErrors(prev => ({ ...prev, displayName: '' }));
                  }}
                  placeholder="Enter display name"
                  placeholderTextColor={COLORS.textSecondary}
                />
                <Icon name="account" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              </View>
              {validationErrors.displayName ? (
                <Text style={styles.errorText}>{validationErrors.displayName}</Text>
              ) : null}
              <TouchableOpacity
                style={[styles.updateButton, !displayName && styles.updateButtonDisabled]}
                onPress={updateProfileInfo}
                disabled={loading || !displayName}
              >
                <Text style={styles.updateButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Password */}
          <View style={styles.settingItem}>
            <View style={styles.inputContainer}>
              <Text style={[styles.settingText, { color: COLORS.textPrimary }]}>Change Password</Text>
              
              <View style={styles.passwordSection}>
                <View style={styles.currentPasswordContainer}>
                  <Text style={styles.passwordLabel}>Current Password</Text>
                  <View style={styles.maskedPasswordContainer}>
                    <Text style={styles.maskedPassword}>
                      {getMaskedPassword()}
                    </Text>
                    <Icon 
                      name="lock" 
                      size={24} 
                      color={COLORS.textSecondary} 
                      style={styles.lockIcon} 
                    />
                  </View>
                  <Text style={styles.passwordHint}>
                    For security reasons, we cannot display your actual password. Use the Reset Password button if you need to change it.
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.button, styles.forgotPasswordButton]}
                  onPress={() => setShowForgotPasswordModal(true)}
                  disabled={loading}
                >
                  <Icon name="lock-reset" size={20} color={COLORS.white} style={styles.buttonIcon} />
                  <Text style={styles.forgotPasswordButtonText}>Reset Password</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: COLORS.card }]}>
          <Text style={[styles.sectionTitle, { color: COLORS.textPrimary }]}>Storage</Text>
          
          <TouchableOpacity
            style={[styles.settingItem, { borderBottomColor: COLORS.border }]}
            onPress={handleClearCache}
            disabled={loading}
          >
            <View style={styles.settingLeft}>
              <Icon name="delete" size={24} color={COLORS.primary} />
              <View>
                <Text style={[styles.settingText, { color: COLORS.textPrimary }]}>Clear Cache</Text>
                <Text style={[styles.settingDescription, { color: COLORS.textSecondary }]}>Remove temporary files and data</Text>
              </View>
            </View>
            <Icon name="chevron-right" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Add the Forgot Password Modal */}
      <Modal
        visible={showForgotPasswordModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseForgotPasswordModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {resetEmailSent ? 'Check Your Email' : 'Reset Password'}
              </Text>
              <TouchableOpacity
                onPress={handleCloseForgotPasswordModal}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {!resetEmailSent ? (
              <>
                <View style={styles.modalBody}>
                  <Icon
                    name="email-outline"
                    size={48}
                    color={COLORS.primary}
                    style={styles.modalIcon}
                  />
                  <Text style={styles.modalText}>
                    We'll send a password reset link to your email address:
                  </Text>
                  <Text style={styles.modalEmail}>{user?.email}</Text>
                  <Text style={styles.modalSubtext}>
                    Click the link in the email to reset your password. The link will expire in 1 hour.
                  </Text>
                </View>
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton]}
                    onPress={handleCloseForgotPasswordModal}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.confirmButton]}
                    onPress={handleForgotPassword}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color={COLORS.white} />
                    ) : (
                      <Text style={styles.confirmButtonText}>Send Reset Link</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.modalBody}>
                <Icon
                  name="email-check-outline"
                  size={48}
                  color={COLORS.success}
                  style={styles.modalIcon}
                />
                <Text style={styles.modalText}>
                  Password reset email sent!
                </Text>
                <Text style={styles.modalSubtext}>
                  Please check your email and follow the instructions to reset your password.
                </Text>
                <TouchableOpacity
                  style={[styles.modalButton, styles.confirmButton]}
                  onPress={handleCloseForgotPasswordModal}
                >
                  <Text style={styles.confirmButtonText}>Got it</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingLarge,
    margin: SIZES.marginLarge,
    ...SHADOWS.small,
  },
  sectionTitle: {
    fontSize: FONTS.h4,
    fontWeight: 'bold',
    marginBottom: SIZES.marginLarge,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.paddingMedium,
    borderBottomWidth: 1,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    fontSize: FONTS.body3,
    marginBottom: 4,
  },
  inputContainer: {
    flex: 1,
    marginLeft: SIZES.marginSmall,
  },
  inputWrapper: {
    position: 'relative',
    marginBottom: SIZES.marginSmall,
  },
  input: {
    height: 45,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSmall,
    paddingHorizontal: SIZES.paddingMedium,
    paddingLeft: 40, // Space for left icon
    color: COLORS.textPrimary,
    backgroundColor: COLORS.white,
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 12,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: FONTS.body4,
    marginTop: 4,
  },
  updateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.paddingMedium,
    paddingVertical: SIZES.paddingSmall,
    borderRadius: SIZES.radiusSmall,
    alignItems: 'center',
    marginTop: SIZES.marginSmall,
    alignSelf: 'flex-start',
  },
  updateButtonDisabled: {
    backgroundColor: COLORS.gray,
    opacity: 0.7,
  },
  updateButtonText: {
    color: COLORS.white,
    fontSize: FONTS.body3,
    fontWeight: '600',
  },
  settingDescription: {
    fontSize: FONTS.body4,
    marginTop: 2,
  },
  headerGradient: {
    paddingTop: StatusBar.currentHeight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIZES.paddingLarge,
    paddingVertical: SIZES.paddingLarge,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONTS.h3,
    fontWeight: '700',
    color: COLORS.white,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  checkbox: {
    marginRight: SIZES.marginSmall,
  },
  checkboxLabel: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
  },
  modeContainer: {
    flexDirection: 'row',
    marginTop: SIZES.marginSmall,
    borderRadius: SIZES.radiusSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  modeButton: {
    flex: 1,
    paddingVertical: SIZES.paddingSmall,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  modeButtonActive: {
    backgroundColor: COLORS.primary,
  },
  modeButtonText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
  },
  modeButtonTextActive: {
    color: COLORS.white,
  },
  wateringButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    padding: SIZES.paddingMedium,
    borderRadius: SIZES.radiusSmall,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SIZES.marginMedium,
  },
  wateringButtonDisabled: {
    backgroundColor: COLORS.gray,
    opacity: 0.7,
  },
  wateringButtonIcon: {
    marginRight: SIZES.marginSmall,
  },
  wateringButtonText: {
    ...FONTS.body2,
    color: COLORS.white,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLarge,
    width: '90%',
    maxWidth: 400,
    padding: SIZES.paddingLarge,
    ...SHADOWS.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  modalTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: SIZES.paddingSmall,
  },
  modalBody: {
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  modalIcon: {
    marginBottom: SIZES.marginMedium,
  },
  modalText: {
    fontSize: FONTS.body1,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SIZES.marginSmall,
  },
  modalEmail: {
    fontSize: FONTS.body2,
    color: COLORS.primary,
    fontWeight: '600',
    marginBottom: SIZES.marginMedium,
  },
  modalSubtext: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SIZES.marginMedium,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SIZES.marginMedium,
  },
  modalButton: {
    flex: 1,
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.lightGray,
    marginRight: SIZES.marginSmall,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    marginLeft: SIZES.marginSmall,
  },
  cancelButtonText: {
    color: COLORS.textPrimary,
    fontSize: FONTS.body2,
    fontWeight: '600',
  },
  confirmButtonText: {
    color: COLORS.white,
    fontSize: FONTS.body2,
    fontWeight: '600',
  },
  passwordButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SIZES.marginMedium,
  },
  button: {
    flex: 1,
    marginRight: SIZES.marginSmall,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: FONTS.body3,
    fontWeight: '600',
  },
  forgotButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: SIZES.paddingMedium,
  },
  forgotButtonText: {
    color: COLORS.primary,
    fontSize: FONTS.body3,
    fontWeight: '500',
  },
  passwordSection: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingLarge,
    marginTop: SIZES.marginSmall,
  },
  currentPasswordContainer: {
    marginBottom: SIZES.marginLarge,
  },
  passwordLabel: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginSmall,
  },
  maskedPasswordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radiusSmall,
    padding: SIZES.paddingMedium,
    marginBottom: SIZES.marginSmall,
  },
  maskedPassword: {
    flex: 1,
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 2, // Increased spacing for better readability
  },
  lockIcon: {
    marginLeft: SIZES.marginSmall,
  },
  passwordHint: {
    fontSize: FONTS.body4,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  forgotPasswordButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    marginTop: SIZES.marginMedium,
  },
  buttonIcon: {
    marginRight: SIZES.marginSmall,
  },
  forgotPasswordButtonText: {
    color: COLORS.white,
    fontSize: FONTS.body2,
    fontWeight: '600',
  },
});

export default SettingsScreen;
