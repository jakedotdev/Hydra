import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { resetPassword } from '../../services/authService';

// Validation schema
const ForgotPasswordSchema = Yup.object().shape({
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
});

const ForgotPasswordScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleResetPassword = async (values) => {
    try {
      setLoading(true);
      setError('');
      setSuccess(false);
      
      await resetPassword(values.email);
      
      setSuccess(true);
    } catch (error) {
      setError(
        error.message || 'An error occurred. Please try again.'
      );
      console.error('Reset password error:', error);
    } finally {
      setLoading(false);
    }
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
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.title}>Forgot Password</Text>
            <Text style={styles.subtitle}>
              Enter your email address and we'll send you a link to reset your password
            </Text>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            
            {success ? (
              <View style={styles.successContainer}>
                <Text style={styles.successText}>
                  Password reset email sent! Check your inbox for further instructions.
                </Text>
                <Button
                  title="Back to Login"
                  onPress={() => navigation.navigate('Login')}
                  style={styles.backToLoginButton}
                />
              </View>
            ) : (
              <Formik
                initialValues={{ email: '' }}
                validationSchema={ForgotPasswordSchema}
                onSubmit={handleResetPassword}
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
                      onChangeText={handleChange('email')}
                      onBlur={handleBlur('email')}
                      error={errors.email}
                      touched={touched.email}
                      keyboardType="email-address"
                      icon="email-outline"
                    />

                    <Button
                      title="Reset Password"
                      onPress={handleSubmit}
                      loading={loading}
                      style={styles.resetButton}
                    />
                  </View>
                )}
              </Formik>
            )}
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
  backButtonText: {
    color: COLORS.primary,
    fontSize: FONTS.body2,
    fontWeight: '500',
  },
  formContainer: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingLarge,
    marginBottom: SIZES.marginLarge,
  },
  title: {
    fontSize: FONTS.h2,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  subtitle: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginLarge,
  },
  errorText: {
    color: COLORS.danger,
    marginBottom: SIZES.marginMedium,
    fontSize: FONTS.body3,
  },
  form: {
    marginBottom: SIZES.marginMedium,
  },
  resetButton: {
    marginTop: SIZES.marginMedium,
  },
  successContainer: {
    alignItems: 'center',
    padding: SIZES.paddingMedium,
  },
  successText: {
    color: COLORS.success,
    fontSize: FONTS.body2,
    textAlign: 'center',
    marginBottom: SIZES.marginLarge,
  },
  backToLoginButton: {
    marginTop: SIZES.marginMedium,
  },
});

export default ForgotPasswordScreen;
