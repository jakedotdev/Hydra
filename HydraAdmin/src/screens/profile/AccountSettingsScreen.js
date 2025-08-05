import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Alert,
  Platform,
  PermissionsAndroid,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../context/AdminAuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'react-native-fs';
import LinearGradient from 'react-native-linear-gradient';
import { getAuth, EmailAuthProvider, reauthenticateWithCredential, sendEmailVerification } from 'firebase/auth';

const AccountSettingsScreen = ({ navigation }) => {
  const { user, userProfile, updateUserProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [passwordLength, setPasswordLength] = useState(0);
  const auth = getAuth();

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

  useEffect(() => {
    const getPasswordInfo = async () => {
      if (!user) return;
      
      try {
        const currentUser = auth.currentUser;
        if (currentUser) {
          setPasswordLength(8); // Standard representation
        }
      } catch (error) {
        console.error('Error getting password info:', error);
      }
    };

    getPasswordInfo();
  }, [user]);

  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={48} color={COLORS.error} />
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

  const handleForgotPassword = async () => {
    if (!user?.email) {
      Alert.alert('Error', 'No email address found for your account');
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, user.email);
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

  const handleCloseForgotPasswordModal = () => {
    setShowForgotPasswordModal(false);
    setResetEmailSent(false);
  };

  const getMaskedPassword = () => {
    return '•'.repeat(passwordLength);
  };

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
              await AsyncStorage.clear();
              const imageCacheDir = `${FileSystem.CachesDirectoryPath}/images`;
              await FileSystem.unlink(imageCacheDir).catch(() => {});
              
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
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account Settings</Text>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView}>
        {/* Account Settings Section */}
        <View style={[styles.section, { backgroundColor: COLORS.white }]}>
          <Text style={[styles.sectionTitle, { color: COLORS.adminPrimary }]}>Profile</Text>
          
          {/* Display Name */}
          <View style={styles.settingItem}>
            <View style={styles.inputContainer}>
              <Text style={[styles.settingText, { color: COLORS.textPrimary }]}>Display Name</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={[styles.input]}
                  value={displayName}
                  onChangeText={(text) => {
                    setDisplayName(text);
                  }}
                  placeholder="Enter display name"
                  placeholderTextColor={COLORS.textSecondary}
                />
                <Icon name="account" size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
              </View>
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
              <Text style={[styles.settingText, { color: COLORS.textPrimary }]}>Password</Text>
              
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
                    For security reasons, we cannot display your actual password.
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

        {/* Storage Section */}
        <View style={[styles.section, { backgroundColor: COLORS.white }]}>
          <Text style={[styles.sectionTitle, { color: COLORS.adminPrimary }]}>Storage</Text>
          
          <TouchableOpacity
            style={[styles.settingItem]}
            onPress={handleClearCache}
            disabled={loading}
          >
            <View style={styles.settingLeft}>
              <Icon name="delete" size={24} color={COLORS.adminPrimary} />
              <View>
                <Text style={[styles.settingText, { color: COLORS.textPrimary }]}>Clear Cache</Text>
                <Text style={[styles.settingDescription, { color: COLORS.textSecondary }]}>Remove temporary files and data</Text>
              </View>
            </View>
            <Icon name="chevron-right" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Forgot Password Modal */}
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
                    color={COLORS.adminPrimary}
                    style={styles.modalIcon}
                  />
                  <Text style={styles.modalText}>
                    We'll send a password reset link to your email address:
                  </Text>
                  <Text style={styles.modalEmail}>{user?.email}</Text>
                  <Text style={styles.modalSubtext}>
                    Click the link in the email to reset your password.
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
                  Please check your email and follow the instructions.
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

      {/* Loading Overlay */}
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
    paddingLeft: 40,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.white,
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 12,
  },
  updateButton: {
    backgroundColor: COLORS.adminPrimary,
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
  passwordSection: {
    backgroundColor: COLORS.lightBackground,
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
    letterSpacing: 2,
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
    backgroundColor: COLORS.adminPrimary,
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
    color: COLORS.adminPrimary,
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
    backgroundColor: COLORS.adminPrimary,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SIZES.marginMedium,
    color: COLORS.textPrimary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingLarge,
  },
  errorText: {
    fontSize: FONTS.body1,
    color: COLORS.textPrimary,
    marginVertical: SIZES.marginLarge,
    textAlign: 'center',
  },
  signInButton: {
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.paddingLarge,
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
  },
  signInButtonText: {
    color: COLORS.white,
    fontSize: FONTS.body2,
    fontWeight: '600',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
});

export default AccountSettingsScreen;