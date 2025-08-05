import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';

const AppInfoScreen = ({ navigation }) => {
  const appInfo = {
    version: '1.0.0',
    buildNumber: '1',
    developer: 'Hydra Team',
    description: 'Hydra is your intelligent plant care companion. Monitor your plants\' health, get personalized care recommendations, and track their growth with our advanced sensor technology.',
    features: [
      'Real-time plant monitoring',
      'Smart watering schedules',
      'Plant health analytics',
      'Care recommendations',
      'Plant identification',
      'Community features',
    ],
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>App Information</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/images/hydra-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.appName}>Hydra</Text>
          <Text style={styles.version}>Version {appInfo.version}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About Hydra</Text>
          <Text style={styles.description}>{appInfo.description}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Features</Text>
          {appInfo.features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <Icon name="check-circle" size={20} color={COLORS.success} />
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Developer Information</Text>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Developer</Text>
            <Text style={styles.infoValue}>{appInfo.developer}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue}>{appInfo.version}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Build Number</Text>
            <Text style={styles.infoValue}>{appInfo.buildNumber}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal</Text>
          <TouchableOpacity
            style={styles.linkItem}
            onPress={() => navigation.navigate('PrivacyPolicy')}
          >
            <Icon name="shield-account" size={24} color={COLORS.primary} />
            <Text style={styles.linkText}>Privacy Policy</Text>
            <Icon name="chevron-right" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkItem}
            onPress={() => navigation.navigate('TermsOfService')}
          >
            <Icon name="file-document" size={24} color={COLORS.primary} />
            <Text style={styles.linkText}>Terms of Service</Text>
            <Icon name="chevron-right" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.copyright}>© 2025 Hydra. All rights reserved.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.paddingLarge,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    marginRight: SIZES.marginMedium,
  },
  title: {
    fontSize: FONTS.h2,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  content: {
    flex: 1,
    padding: SIZES.paddingLarge,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: SIZES.marginMedium,
  },
  appName: {
    fontSize: FONTS.h1,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.marginSmall,
  },
  version: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
  },
  section: {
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
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginMedium,
  },
  description: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  featureText: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginLeft: SIZES.marginSmall,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SIZES.paddingSmall,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.paddingMedium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  linkText: {
    flex: 1,
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginMedium,
  },
  footer: {
    alignItems: 'center',
    marginTop: SIZES.marginLarge,
    marginBottom: SIZES.marginLarge,
  },
  copyright: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
  },
});

export default AppInfoScreen; 