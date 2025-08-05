import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';

const PrivacyPolicyScreen = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.lastUpdated}>Last Updated: May 15, 2025</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Introduction</Text>
          <Text style={styles.text}>
            Welcome to Hydra. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you about how we look after your personal data when you visit our application and tell you about your privacy rights and how the law protects you.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Data We Collect</Text>
          <Text style={styles.text}>
            We collect several types of information from and about users of our application, including:
          </Text>
          <Text style={styles.bulletPoint}>• Personal identification information (Name, email address)</Text>
          <Text style={styles.bulletPoint}>• Plant care data (watering schedules, plant types, care instructions)</Text>
          <Text style={styles.bulletPoint}>• Device information (device type, operating system)</Text>
          <Text style={styles.bulletPoint}>• Usage data (how you interact with our application)</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. How We Use Your Data</Text>
          <Text style={styles.text}>
            We use the collected data for various purposes:
          </Text>
          <Text style={styles.bulletPoint}>• To provide and maintain our service</Text>
          <Text style={styles.bulletPoint}>• To notify you about changes to our service</Text>
          <Text style={styles.bulletPoint}>• To provide customer support</Text>
          <Text style={styles.bulletPoint}>• To gather analysis or valuable information to improve our service</Text>
          <Text style={styles.bulletPoint}>• To monitor the usage of our service</Text>
          <Text style={styles.bulletPoint}>• To detect, prevent and address technical issues</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Data Security</Text>
          <Text style={styles.text}>
            We have implemented appropriate security measures to prevent your personal data from being accidentally lost, used, or accessed in an unauthorized way, altered, or disclosed. We limit access to your personal data to those employees, agents, contractors, and other third parties who have a business need to know.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. Your Rights</Text>
          <Text style={styles.text}>
            Under certain circumstances, you have rights under data protection laws in relation to your personal data, including the right to:
          </Text>
          <Text style={styles.bulletPoint}>• Request access to your personal data</Text>
          <Text style={styles.bulletPoint}>• Request correction of your personal data</Text>
          <Text style={styles.bulletPoint}>• Request erasure of your personal data</Text>
          <Text style={styles.bulletPoint}>• Object to processing of your personal data</Text>
          <Text style={styles.bulletPoint}>• Request restriction of processing your personal data</Text>
          <Text style={styles.bulletPoint}>• Request transfer of your personal data</Text>
          <Text style={styles.bulletPoint}>• Right to withdraw consent</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. Contact Us</Text>
          <Text style={styles.text}>
            If you have any questions about this Privacy Policy, please contact us at:
          </Text>
          <Text style={styles.contact}>Email: hydra.iot.app@gmail.com</Text>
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
    backgroundColor: COLORS.white,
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
  lastUpdated: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginLarge,
  },
  section: {
    marginBottom: SIZES.marginLarge,
  },
  sectionTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  text: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    lineHeight: 24,
    marginBottom: SIZES.marginSmall,
  },
  bulletPoint: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginMedium,
    marginBottom: SIZES.marginSmall,
  },
  contact: {
    fontSize: FONTS.body2,
    color: COLORS.primary,
    fontWeight: 'bold',
    marginTop: SIZES.marginSmall,
    marginBottom: SIZES.marginMedium,
  },
});

export default PrivacyPolicyScreen; 