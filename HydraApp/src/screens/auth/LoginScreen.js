import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Image,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Formik } from 'formik';
import * as Yup from 'yup';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { loginUser } from '../../services/authService';

const { width } = Dimensions.get('window');

// Validation schema
const LoginSchema = Yup.object().shape({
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

const LoginScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);

  const handleLogin = async (values) => {
    try {
      setLoading(true);
      setError('');

      await loginUser(values.email, values.password, rememberMe);

      // Save remember me preference
      if (rememberMe) {
        await AsyncStorage.setItem('rememberMe', 'true');
        await AsyncStorage.setItem('userEmail', values.email);
      } else {
        await AsyncStorage.removeItem('rememberMe');
        await AsyncStorage.removeItem('userEmail');
      }

      // Auth context will handle navigation after successful login
    } catch (error) {
      setError(getErrorMessage(error));
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check for saved remember me preference
  useEffect(() => {
    const checkRememberMe = async () => {
      try {
        const savedRememberMe = await AsyncStorage.getItem('rememberMe');
        const savedEmail = await AsyncStorage.getItem('userEmail');
        
        if (savedRememberMe === 'true' && savedEmail) {
          setRememberMe(true);
          // Pre-fill email if remember me was enabled
          if (formikRef.current) {
            formikRef.current.setFieldValue('email', savedEmail);
          }
        }
      } catch (error) {
        console.error('Error checking remember me:', error);
      }
    };

    checkRememberMe();
  }, []);

  const formikRef = useRef();

  // Update form validation whenever values change
  const validateForm = (values) => {
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
    const isPasswordValid = values.password.length > 0;
    setIsFormValid(isEmailValid && isPasswordValid);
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
          <View style={styles.formContainer}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/images/hydra-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.headerContainer}>
              <Text style={styles.welcomeText}>Welcome Back!</Text>
              <Text style={styles.subtitle}>Sign in to continue</Text>
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <Icon name="alert-circle" size={20} color={COLORS.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Formik
              innerRef={formikRef}
              initialValues={{ email: '', password: '' }}
              validationSchema={LoginSchema}
              onSubmit={handleLogin}
              validate={validateForm}
            >
              {({
                handleChange,
                handleBlur,
                handleSubmit,
                values,
                errors,
                touched,
              }) => (
                <View style={styles.form}>
                  <Input
                    label="Email"
                    placeholder="Enter your email"
                    value={values.email}
                    onChangeText={(text) => {
                      handleChange('email')(text);
                      validateForm({ ...values, email: text });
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
                      validateForm({ ...values, password: text });
                    }}
                    onBlur={handleBlur('password')}
                    error={touched.password && errors.password}
                    leftIcon="lock"
                    secureTextEntry={!showPassword}
                    rightIcon={showPassword ? 'eye-off' : 'eye'}
                    onRightIconPress={() => setShowPassword(!showPassword)}
                  />

                  <View style={styles.rememberMeContainer}>
                    <TouchableOpacity
                      style={styles.rememberMeCheckbox}
                      onPress={() => setRememberMe(!rememberMe)}
                    >
                      <Icon
                        name={rememberMe ? "checkbox-marked" : "checkbox-blank-outline"}
                        size={24}
                        color={rememberMe ? COLORS.primary : COLORS.gray}
                      />
                      <Text style={styles.rememberMeText}>Remember Me</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => navigation.navigate('ForgotPassword')}
                      style={styles.forgotPasswordContainer}
                    >
                      <Text style={styles.forgotPasswordText}>
                        Forgot Password?
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Button
                    title="Sign In"
                    onPress={handleSubmit}
                    loading={loading}
                    style={[styles.button, !isFormValid && styles.buttonDisabled]}
                    disabled={!isFormValid}
                    textStyle={!isFormValid && styles.buttonTextDisabled}
                  />
                </View>
              )}
            </Formik>

            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>Don't have an account?</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Register')}
                style={styles.registerButton}
              >
                <Text style={styles.registerLink}>Create Account</Text>
                <Icon name="arrow-right" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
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
  formContainer: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLarge,
    padding: SIZES.paddingLarge,
    marginTop: SIZES.marginLarge,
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
    width: width * 0.6,
    height: width * 0.6,
    marginBottom: SIZES.height5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  headerContainer: {
    marginBottom: SIZES.marginLarge,
  },
  welcomeText: {
    fontSize: FONTS.h1,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  subtitle: {
    fontSize: FONTS.body1,
    color: COLORS.textSecondary,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: SIZES.paddingMedium,
    borderRadius: SIZES.radiusSmall,
    marginBottom: SIZES.marginMedium,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: FONTS.body3,
    marginLeft: SIZES.marginSmall,
    flex: 1,
  },
  form: {
    marginBottom: SIZES.marginMedium,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.marginMedium,
  },
  rememberMeCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rememberMeText: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    marginLeft: SIZES.marginSmall,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: SIZES.marginLarge,
  },
  forgotPasswordText: {
    color: COLORS.primary,
    fontSize: FONTS.body3,
    fontWeight: '500',
  },
  button: {
    marginTop: SIZES.marginMedium,
    backgroundColor: COLORS.primary,
    height: 56,
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#E5E7EB',
    opacity: 1,
    height: 48,
    justifyContent: 'center',
  },
  buttonTextDisabled: {
    color: '#9CA3AF',
    opacity: 1,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SIZES.marginMedium,
    paddingTop: SIZES.paddingMedium,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  registerText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.body3,
  },
  registerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 5,
  },
  registerLink: {
    color: COLORS.primary,
    fontSize: FONTS.body3,
    fontWeight: 'bold',
    marginRight: 4,
  },
});

export default LoginScreen;
