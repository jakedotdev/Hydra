import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../context/AdminAuthContext';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';

const { width, height } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn, resetPassword } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      await signIn(email, password);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address first');
      return;
    }

    try {
      setLoading(true);
      await resetPassword(email);
      Alert.alert(
        'Password Reset Sent',
        'A password reset link has been sent to your email address. Please check your inbox and follow the instructions to reset your password.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to send password reset email');
    } finally {
      setLoading(false);
    }
  };

  // Top gear icons component
  const TopGears = () => (
    <View style={styles.topWaveContainer}>
      <LinearGradient
        colors={[COLORS.adminPrimary, '#81C784']}
        style={styles.topWave}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.iconsContainer}>
          <Icon name="cog" size={24} color="rgba(255, 255, 255, 0.3)" style={styles.icon1} />
          <Icon name="cog" size={32} color="rgba(255, 255, 255, 0.4)" style={styles.icon2} />
          <Icon name="cog" size={20} color="rgba(255, 255, 255, 0.2)" style={styles.icon3} />
          <Icon name="cog" size={28} color="rgba(255, 255, 255, 0.3)" style={styles.icon4} />
          <Icon name="cog" size={16} color="rgba(255, 255, 255, 0.2)" style={styles.icon5} />
          <Icon name="cog" size={22} color="rgba(255, 255, 255, 0.25)" style={styles.icon6} />
          <Icon name="cog" size={30} color="rgba(255, 255, 255, 0.35)" style={styles.icon7} />
          <Icon name="cog" size={18} color="rgba(255, 255, 255, 0.2)" style={styles.icon8} />
          <Icon name="cog" size={26} color="rgba(255, 255, 255, 0.3)" style={styles.icon9} />
          <Icon name="cog" size={14} color="rgba(255, 255, 255, 0.15)" style={styles.icon10} />
        </View>
      </LinearGradient>
    </View>
  );

  // Bottom flower icons component
  const BottomFlowers = () => (
    <View style={styles.bottomWaveContainer}>
      <LinearGradient
        colors={['#81C784', COLORS.adminPrimary]}
        style={styles.bottomWave}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.iconsContainer}>
          <Icon name="flower" size={28} color="rgba(255, 255, 255, 0.4)" style={styles.flowerIcon1} />
          <Icon name="flower" size={20} color="rgba(255, 255, 255, 0.3)" style={styles.flowerIcon2} />
          <Icon name="flower" size={36} color="rgba(255, 255, 255, 0.5)" style={styles.flowerIcon3} />
          <Icon name="flower" size={16} color="rgba(255, 255, 255, 0.2)" style={styles.flowerIcon4} />
          <Icon name="flower" size={24} color="rgba(255, 255, 255, 0.3)" style={styles.flowerIcon5} />
          <Icon name="flower" size={22} color="rgba(255, 255, 255, 0.25)" style={styles.flowerIcon6} />
          <Icon name="flower" size={34} color="rgba(255, 255, 255, 0.45)" style={styles.flowerIcon7} />
          <Icon name="flower" size={18} color="rgba(255, 255, 255, 0.2)" style={styles.flowerIcon8} />
          <Icon name="flower" size={26} color="rgba(255, 255, 255, 0.3)" style={styles.flowerIcon9} />
          <Icon name="flower" size={14} color="rgba(255, 255, 255, 0.15)" style={styles.flowerIcon10} />
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <LinearGradient
      colors={[COLORS.adminPrimary, '#81C784', COLORS.adminPrimary]}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <TopGears />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            <View style={styles.headerContainer}>
              <Icon
                name="shield-account"
                size={80}
                color={COLORS.adminPrimary}
                style={styles.logo}
              />
              <Text style={styles.title}>Hydra Admin</Text>
              <Text style={styles.subtitle}>Sign in to your account</Text>
            </View>

            <View style={styles.inputContainer}>
              <Icon
                name="email"
                size={24}
                color={COLORS.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon
                name="lock"
                size={24}
                color={COLORS.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.forgotPasswordLink}
              onPress={handleForgotPassword}
              disabled={loading}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.buttonText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.registerLink}
              onPress={() => navigation.navigate('AdminRegister')}
            >
              <Text style={styles.registerText}>
                Don't have an account?{' '}
                <Text style={styles.registerTextBold}>Register</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      
      <BottomFlowers />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Top wave styles
  topWaveContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.25,
    zIndex: 1,
  },
  topWave: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  // Bottom wave styles
  bottomWaveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.25,
    zIndex: 1,
  },
  bottomWave: {
    flex: 1,
    justifyContent: 'flex-start',
  },
   // Icons container and positioning styles
  iconsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: 50,
    height: 80,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  // Gear icons (top) - positioned to avoid overlaps
  icon1: {
    position: 'absolute',
    top: 1,
    left: '8%',
  },
  icon2: {
    position: 'absolute',
    top: -20,
    right: '12%',
  },
  icon3: {
    position: 'absolute',
    top: -10,
    left: '45%',
  },
  icon4: {
    position: 'absolute',
    top: -46,
    left: '75%',
  },
  icon5: {
    position: 'absolute',
    top: 35,
    left: '25%',
  },
  icon6: {
    position: 'absolute',
    top: -27,
    right: '5%',
  },
  icon7: {
    position: 'absolute',
    top: 19,
    left: '60%',
  },
  icon8: {
    position: 'absolute',
    top: 41,
    right: '25%',
  },
  icon9: {
    position: 'absolute',
    top: 28,
    left: '85%',
  },
  icon10: {
    position: 'absolute',
    top: -10,
    left: '15%',
  },
  // Flower icons (bottom) - positioned to avoid overlaps and stay at bottom
  flowerIcon1: {
    position: 'absolute',
    bottom: -20,
    left: '10%',
  },
  flowerIcon2: {
    position: 'absolute',
    bottom: -29,
    right: '15%',
  },
  flowerIcon3: {
    position: 'absolute',
    bottom: -38,
    left: '25%',
  },
  flowerIcon4: {
    position: 'absolute',
    bottom: -15,
    left: '60%',
  },
  flowerIcon5: {
    position: 'absolute',
    bottom: -36,
    right: '25%',
  },
  flowerIcon6: {
    position: 'absolute',
    bottom: 3,
    left: '45%',
  },
  flowerIcon7: {
    position: 'absolute',
    bottom: -59,
    right: '5%',
  },
  flowerIcon8: {
    position: 'absolute',
    bottom: 4,
    left: '75%',
  },
  flowerIcon9: {
    position: 'absolute',
    bottom: 7,
    left: '85%',
  },
  flowerIcon10: {
    position: 'absolute',
    bottom: 2.5,
    right: '35%',
  },
  keyboardAvoid: {
    flex: 1,
    zIndex: 2,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SIZES.padding,
    paddingTop: height * 0.15,
    paddingBottom: height * 0.15,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: SIZES.padding * 2,
  },
  logo: {
    marginBottom: SIZES.padding,
  },
  title: {
    ...FONTS.h1,
    color: COLORS.adminPrimary,
    fontWeight: 'bold',
    marginBottom: SIZES.base,
  },
  subtitle: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
  },
  formContainer: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius * 2,
    padding: SIZES.padding * 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.padding,
    paddingHorizontal: SIZES.padding,
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputIcon: {
    marginRight: SIZES.base,
  },
  input: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.textPrimary,
  },
  eyeIcon: {
    padding: SIZES.base,
  },
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    marginTop: SIZES.base,
    marginBottom: SIZES.padding,
  },
  forgotPasswordText: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    backgroundColor: COLORS.adminPrimary,
    borderRadius: SIZES.radius,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SIZES.padding,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    ...FONTS.h3,
    color: COLORS.white,
  },
  registerLink: {
    marginTop: SIZES.padding * 2,
    alignItems: 'center',
  },
  registerText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
  },
  registerTextBold: {
    color: COLORS.adminPrimary,
    fontWeight: 'bold',
  },
});

export default LoginScreen; 