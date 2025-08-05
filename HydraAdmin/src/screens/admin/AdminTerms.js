import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import LinearGradient from 'react-native-linear-gradient';

const AdminTerms = ({ navigation }) => {
  const sections = [
    {
      title: 'Terms of Service',
      content: `By using Hydra Admin, you agree to these terms of service:

1. **Acceptance of Terms**
   You must accept and comply with these terms to use our service.

2. **User Responsibilities**
   - Maintain the security of your account
   - Use the service for lawful purposes only
   - Respect other users' privacy and rights

3. **Service Availability**
   We strive for 99.9% uptime but cannot guarantee uninterrupted service.

4. **Data Usage**
   Your data is used to provide and improve our services.

5. **Termination**
   We may terminate accounts that violate these terms.`,
    },
    {
      title: 'Privacy Policy',
      content: `Your privacy is important to us. This policy explains how we handle your data:

1. **Information We Collect**
   - Account information (email, name)
   - Usage data and analytics
   - Device information for security

2. **How We Use Your Data**
   - Provide and improve our services
   - Send important notifications
   - Ensure security and prevent fraud

3. **Data Sharing**
   We do not sell your personal data. We may share data with:
   - Service providers (with your consent)
   - Legal authorities (when required by law)

4. **Data Security**
   We implement industry-standard security measures to protect your data.

5. **Your Rights**
   You can request access, correction, or deletion of your data.`,
    },
    {
      title: 'Data Protection',
      content: `We are committed to protecting your data:

1. **Encryption**
   All data is encrypted in transit and at rest.

2. **Access Controls**
   Strict access controls limit who can view your data.

3. **Regular Audits**
   We conduct regular security audits and updates.

4. **Incident Response**
   We have procedures for handling security incidents.

5. **Compliance**
   We comply with relevant data protection regulations.`,
    },
  ];

  const renderSection = (section, index) => (
    <View key={index} style={styles.section}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
      <Text style={styles.sectionContent}>{section.content}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={[COLORS.adminPrimary, '#6BBF76']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>Terms & Privacy</Text>
              <Text style={styles.headerSubtitle}>Legal information and policies</Text>
            </View>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.introSection}>
            <Icon name="shield-check" size={48} color={COLORS.adminPrimary} />
            <Text style={styles.introTitle}>Your Privacy Matters</Text>
            <Text style={styles.introText}>
              We are committed to protecting your data and being transparent about how we use it.
            </Text>
          </View>

          {sections.map(renderSection)}

          {/* Contact Section */}
          <View style={styles.contactSection}>
            <Text style={styles.contactTitle}>Questions?</Text>
            <Text style={styles.contactText}>
              If you have questions about these terms or our privacy policy, please contact us:
            </Text>
            <View style={styles.contactItem}>
              <Icon name="email" size={20} color={COLORS.adminPrimary} />
              <Text style={styles.contactEmail}>hydra.iot@gmail.com</Text>
            </View>
          </View>

          {/* Last Updated */}
          <View style={styles.updatedSection}>
            <Text style={styles.updatedText}>
              Last updated: January 2024
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollView: {
    flex: 1,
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
  headerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
  content: {
    padding: SIZES.padding,
  },
  introSection: {
    alignItems: 'center',
    backgroundColor: COLORS.lightBackground,
    padding: SIZES.base * 3,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base * 3,
  },
  introTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginTop: SIZES.base * 2,
    marginBottom: SIZES.base,
  },
  introText: {
    ...FONTS.body3,
    color: COLORS.gray,
    textAlign: 'center',
  },
  section: {
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base * 2,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  sectionContent: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.black,
    lineHeight: 22,
  },
  contactSection: {
    backgroundColor: COLORS.lightBackground,
    padding: SIZES.base * 2,
    borderRadius: SIZES.radius,
    marginTop: SIZES.base * 2,
  },
  contactTitle: {
    ...FONTS.h4,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  contactText: {
    ...FONTS.body3,
    color: COLORS.gray,
    marginBottom: SIZES.base * 2,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactEmail: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    marginLeft: SIZES.base,
  },
  updatedSection: {
    alignItems: 'center',
    paddingVertical: SIZES.base * 2,
  },
  updatedText: {
    ...FONTS.body4,
    color: COLORS.gray,
  },
});

export default AdminTerms; 