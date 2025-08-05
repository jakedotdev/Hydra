import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { registerUser } from '../../services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

// Validation schema
const RegisterSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, 'Name is too short')
    .max(50, 'Name is too long')
    .required('Name is required'),
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

const getErrorMessage = (error) => {
  // Extract the error code from the Firebase error message
  const errorCode = error?.code || '';

  // Map Firebase error codes to user-friendly messages
  const errorMessages = {
    'auth/email-already-in-use': 'This email is already registered. Please try logging in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/operation-not-allowed': 'Email/password accounts are not enabled. Please contact support.',
    'auth/weak-password': 'Please choose a stronger password.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/user-disabled': 'This account has been disabled. Please contact support.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/requires-recent-login': 'Please log in again to perform this action.',
    'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
    'auth/credential-already-in-use': 'This account is already linked to another user.',
    'auth/invalid-credential': 'Invalid credentials. Please check your email and password.',
    'auth/invalid-verification-code': 'Invalid verification code. Please try again.',
    'auth/invalid-verification-id': 'Invalid verification. Please try again.',
    'auth/missing-verification-code': 'Please enter the verification code.',
    'auth/missing-verification-id': 'Verification failed. Please try again.',
    'auth/quota-exceeded': 'Service temporarily unavailable. Please try again later.',
    'auth/cancelled-popup-request': 'Sign-in was cancelled. Please try again.',
    'auth/popup-blocked': 'Pop-up was blocked. Please allow pop-ups for this site.',
    'auth/popup-closed-by-user': 'Sign-in was cancelled. Please try again.',
    'auth/unauthorized-domain': 'This domain is not authorized. Please contact support.',
  };

  // Return the user-friendly message or a default message
  return errorMessages[errorCode] || 'An error occurred. Please try again.';
};

const RegisterScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const [formValues, setFormValues] = useState({
    name: '',
    email: '',
    password: '',
  });

  // Move password validation logic here
  const validatePassword = (password) => {
    const validations = {
      length: password.length >= 6,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    };
    return Object.values(validations).every(Boolean);
  };

  // Update form validation whenever any relevant state changes
  useEffect(() => {
    const isNameValid = formValues.name.length >= 2 && formValues.name.length <= 50;
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.email);
    const isPasswordValid = validatePassword(formValues.password);
    const isTermsAccepted = privacyAccepted && termsAccepted;

    setIsFormValid(isNameValid && isEmailValid && isPasswordValid && isTermsAccepted);
  }, [formValues, privacyAccepted, termsAccepted]);

  const handleRegister = async (values) => {
    if (!privacyAccepted || !termsAccepted) {
      setError('Please accept both Privacy Policy and Terms of Service to continue');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setValidationError('');

      // Check password validation
      if (!validatePassword(values.password)) {
        setValidationError('Please meet all password requirements');
        return;
      }

      // Create the user account
      const userCredential = await registerUser(values.email, values.password, values.name);

      // Store registration data temporarily
      await AsyncStorage.setItem('@temp_registration', JSON.stringify({
        email: values.email,
        name: values.name,
        timestamp: new Date().toISOString()
      }));

      // Navigate directly to main app
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    } catch (error) {
      setError(getErrorMessage(error));
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Password validation component
  const PasswordValidationDisplay = ({ password }) => {
    const validations = useMemo(() => {
      return {
        length: password.length >= 6,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
      };
    }, [password]);

    const validationItems = [
      { key: 'length', text: 'At least 6 characters' },
      { key: 'uppercase', text: 'One uppercase letter' },
      { key: 'lowercase', text: 'One lowercase letter' },
      { key: 'number', text: 'One number' },
      { key: 'special', text: 'One special character' },
    ];

    return (
      <View style={styles.validationContainer}>
        {validationItems.map((item) => (
          <View key={item.key} style={styles.validationItem}>
            <Icon
              name={validations[item.key] ? 'check-circle' : 'circle-outline'}
              size={16}
              color={validations[item.key] ? COLORS.success : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.validationText,
                validations[item.key] && styles.validationTextSuccess,
              ]}
            >
              {item.text}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <Icon name="arrow-left" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/images/hydra-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>
              Sign up to start monitoring your plants
            </Text>

            {error ? (
              <View style={styles.errorContainer}>
                <Icon name="alert-circle" size={20} color={COLORS.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {validationError ? (
              <View style={styles.errorContainer}>
                <Icon name="alert-circle" size={20} color={COLORS.danger} />
                <Text style={styles.errorText}>{validationError}</Text>
              </View>
            ) : null}

            <Formik
              initialValues={{
                name: '',
                email: '',
                password: '',
              }}
              validationSchema={RegisterSchema}
              onSubmit={handleRegister}
            >
              {({ handleChange, handleBlur, handleSubmit, values, errors, touched }) => (
                <View style={styles.form}>
                  <Input
                    label="Full Name"
                    placeholder="Enter your full name"
                    value={values.name}
                    onChangeText={(text) => {
                      handleChange('name')(text);
                      setFormValues(prev => ({ ...prev, name: text }));
                    }}
                    onBlur={handleBlur('name')}
                    error={touched.name && errors.name}
                    leftIcon="account"
                  />

                  <Input
                    label="Email"
                    placeholder="Enter your email"
                    value={values.email}
                    onChangeText={(text) => {
                      handleChange('email')(text);
                      setFormValues(prev => ({ ...prev, email: text }));
                    }}
                    onBlur={handleBlur('email')}
                    error={touched.email && errors.email}
                    leftIcon="email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />

                  <Input
                    label="Password"
                    placeholder="Enter your password"
                    value={values.password}
                    onChangeText={(text) => {
                      handleChange('password')(text);
                      setFormValues(prev => ({ ...prev, password: text }));
                      setPassword(text);
                    }}
                    onBlur={handleBlur('password')}
                    error={touched.password && errors.password}
                    leftIcon="lock"
                    secureTextEntry={!showPassword}
                    rightIcon={
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Icon
                          name={showPassword ? 'eye-off' : 'eye'}
                          size={24}
                          color={COLORS.textSecondary}
                        />
                      </TouchableOpacity>
                    }
                  />

                  <PasswordValidationDisplay password={values.password} />

                  <View style={styles.checkboxContainer}>
                    <TouchableOpacity
                      style={styles.checkbox}
                      onPress={() => setPrivacyAccepted(!privacyAccepted)}
                    >
                      <Icon
                        name={privacyAccepted ? 'checkbox-marked' : 'checkbox-blank-outline'}
                        size={24}
                        color={privacyAccepted ? COLORS.primary : COLORS.textSecondary}
                      />
                      <Text style={styles.checkboxText}>
                        I accept the{' '}
                        <Text
                          style={styles.link}
                          onPress={() => navigation.navigate('PrivacyPolicy')}
                        >
                          Privacy Policy
                        </Text>
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.checkbox}
                      onPress={() => setTermsAccepted(!termsAccepted)}
                    >
                      <Icon
                        name={termsAccepted ? 'checkbox-marked' : 'checkbox-blank-outline'}
                        size={24}
                        color={termsAccepted ? COLORS.primary : COLORS.textSecondary}
                      />
                      <Text style={styles.checkboxText}>
                        I accept the{' '}
                        <Text
                          style={styles.link}
                          onPress={() => navigation.navigate('TermsOfService')}
                        >
                          Terms of Service
                        </Text>
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Button
                    title="Create Account"
                    onPress={handleSubmit}
                    loading={loading}
                    disabled={!isFormValid || loading}
                    style={styles.button}
                  />

                  <View style={styles.loginContainer}>
                    <Text style={styles.loginText}>Already have an account? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                      <Text style={styles.loginLink}>Log In</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </Formik>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: SIZES.paddingLarge,
    paddingBottom: SIZES.paddingLarge,
  },
  header: {
    marginTop: SIZES.marginLarge,
    marginBottom: SIZES.marginLarge,
  },
  backButton: {
    alignSelf: 'flex-start',
  },
  formContainer: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLarge,
    padding: SIZES.paddingLarge,
    marginBottom: SIZES.marginLarge,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  logo: {
    width: width * 0.3,
    height: width * 0.3,
    marginBottom: SIZES.height1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  title: {
    fontSize: FONTS.h1,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  subtitle: {
    fontSize: FONTS.body1,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginLarge,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2', // Light red background
    padding: SIZES.paddingMedium,
    borderRadius: SIZES.radiusSmall,
    marginBottom: SIZES.marginMedium,
    borderWidth: 1,
    borderColor: '#FCA5A5', // Slightly darker red border
  },
  errorText: {
    color: '#B91C1C', // Dark red text
    fontSize: FONTS.body3,
    marginLeft: SIZES.marginSmall,
    flex: 1,
  },
  form: {
    marginBottom: SIZES.marginMedium,
  },
  validationContainer: {
    marginTop: SIZES.marginSmall,
    marginBottom: SIZES.marginMedium,
    paddingHorizontal: SIZES.paddingSmall,
  },
  validationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  validationText: {
    fontSize: FONTS.body4,
    color: COLORS.textSecondary,
    marginLeft: SIZES.marginSmall,
  },
  validationTextSuccess: {
    color: COLORS.success,
  },
  button: {
    marginTop: SIZES.marginMedium,
    height: 48,
    justifyContent: 'center',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SIZES.marginMedium,
    paddingTop: SIZES.paddingMedium,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  loginText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.body3,
  },
  loginLink: {
    color: COLORS.primary,
    fontSize: FONTS.body3,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  checkboxContainer: {
    marginTop: SIZES.marginMedium,
    marginBottom: SIZES.marginMedium,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  checkboxText: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    flex: 1,
  },
  link: {
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
});

export default RegisterScreen;
