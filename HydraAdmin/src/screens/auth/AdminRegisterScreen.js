import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { useAuth } from '../../context/AdminAuthContext';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, firestore } from '../../config/firebase';

const AdminRegisterScreen = () => {
  const navigation = useNavigation();
  const { signIn, user: currentAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordError, setAdminPasswordError] = useState('');

  const handleRegister = async () => {
    try {
      setError('');
      setAdminPasswordError('');
      setLoading(true);

      // Basic validation
      if (!email || !password || !confirmPassword || !displayName) {
        setError('All fields are required');
        setLoading(false);
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long');
        setLoading(false);
        return;
      }
      if (adminCode !== 'ADMIN123') {
        setError('Invalid admin code');
        setLoading(false);
        return;
      }
      if (!adminPassword) {
        setAdminPasswordError('Please enter your password to confirm.');
        setLoading(false);
        return;
      }
      setAdminPasswordError('');
      // Store current admin credentials
      const adminEmail = currentAdmin?.email;
      const adminPass = adminPassword;
      if (!adminEmail || !adminPass) {
        setAdminPasswordError('Missing admin credentials.');
        setLoading(false);
        return;
      }
      // Create the user account (this will switch session)
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      // Create the admin document in Firestore
      await setDoc(doc(firestore, 'admins', user.uid), {
        email: email,
        displayName: displayName,
        role: 'admin',
        createdAt: new Date().toISOString(),
        adminCode: adminCode
      });
      // Restore admin session
      await signInWithEmailAndPassword(auth, adminEmail, adminPass);
      Alert.alert('Success', 'Admin registered successfully', [
        {
          text: 'OK',
          onPress: () => {
            setEmail('');
            setPassword('');
            setConfirmPassword('');
            setAdminCode('');
            setDisplayName('');
            setAdminPassword('');
            setAdminPasswordError('');
            navigation.goBack();
          },
        },
      ]);
    } catch (error) {
      if (error.code === 'auth/wrong-password') {
        setAdminPasswordError('Incorrect admin password.');
      } else {
        setAdminPasswordError('');
        console.error('[HYDRA-ADMIN] Registration error:', error);
        setError(error.message || 'Failed to register');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      <LinearGradient
        colors={[COLORS.adminPrimary, '#81C784']}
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
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Admin Registration</Text>
            <Text style={styles.headerSubtitle}>Create a new admin account</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.form}>
          {error ? (
            <View style={styles.errorContainer}>
              <Icon name="alert-circle" size={20} color={COLORS.error} style={styles.errorIcon} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.inputContainer}>
              <Icon name="email" size={20} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter email address"
                placeholderTextColor={COLORS.gray}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Display Name</Text>
            <View style={styles.inputContainer}>
              <Icon name="account" size={20} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter display name"
                placeholderTextColor={COLORS.gray}
                value={displayName}
                onChangeText={setDisplayName}
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.inputContainer}>
              <Icon name="lock" size={20} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter password"
                placeholderTextColor={COLORS.gray}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}>
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={COLORS.gray}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <View style={styles.inputContainer}>
              <Icon name="lock-check" size={20} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm password"
                placeholderTextColor={COLORS.gray}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeIcon}>
                <Icon
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={COLORS.gray}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Admin Code</Text>
            <View style={styles.inputContainer}>
              <Icon name="shield-check-outline" size={20} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter admin code"
                placeholderTextColor={COLORS.gray}
                value={adminCode}
                onChangeText={setAdminCode}
                autoCapitalize="none"
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Your Password (for confirmation)</Text>
            <View style={styles.inputContainer}>
              <Icon name="lock-alert" size={20} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.gray}
                value={adminPassword}
                onChangeText={setAdminPassword}
                secureTextEntry
                editable={!loading}
              />
            </View>
            {adminPasswordError ? (
              <Text style={styles.errorText}>{adminPasswordError}</Text>
            ) : null}
          </View>
        </View>
      </ScrollView>

      <View style={styles.stickyFooter}>
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Icon name="account-plus" size={24} color={COLORS.white} />
              <Text style={styles.buttonText}>Register Admin</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.loginText}>
            Already have an account? <Text style={styles.loginTextBold}>Login</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight / 2 : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    marginTop: 0,
  },
  backButton: {
    padding: SIZES.base,
  },
  headerContent: {
    flex: 1,
    marginLeft: SIZES.padding,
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
  scrollContent: {
    flexGrow: 1,
  },
  form: {
    padding: SIZES.padding * 1.5,
  },
  errorContainer: {
    backgroundColor: COLORS.lightError,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.padding,
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorIcon: {
    marginRight: SIZES.base,
  },
  errorText: {
    ...FONTS.body3,
    color: COLORS.error,
    flex: 1,
    fontSize: 14,
    letterSpacing: 0.1,
  },
  inputGroup: {
    marginBottom: SIZES.padding * 1.5,
  },
  inputLabel: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding * 1.2,
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputIcon: {
    marginRight: SIZES.padding,
  },
  input: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    letterSpacing: 0.2,
    paddingVertical: SIZES.base,
  },
  eyeIcon: {
    padding: SIZES.base,
    marginLeft: SIZES.base,
  },
  button: {
    backgroundColor: COLORS.adminPrimary,
    borderRadius: SIZES.radius,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SIZES.padding * 1.5,
    flexDirection: 'row',
    gap: SIZES.base,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  loginLink: {
    marginTop: SIZES.padding * 1.5,
    alignItems: 'center',
  },
  loginText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
    letterSpacing: 0.1,
  },
  stickyFooter: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SIZES.padding * 1.5,
    paddingVertical: SIZES.padding,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  loginTextBold: {
    marginLeft: 4,
    fontWeight: 'bold',
    color: COLORS.adminPrimary,
  },
});

export default AdminRegisterScreen; 