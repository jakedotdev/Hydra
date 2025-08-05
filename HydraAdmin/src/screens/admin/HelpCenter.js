import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';

const HelpCenter = () => {
  const [expandedFaq, setExpandedFaq] = useState(null);

  const faqs = [
    {
      question: 'How do I add a new admin user?',
      answer:
        'To add a new admin user, go to the Admin Permissions screen and click the "Add Admin" button. Enter the email address of the user you want to make an admin, and they will receive an invitation to join the admin panel.',
    },
    {
      question: 'How do I manage plant data?',
      answer:
        'You can manage plant data through the Plants section in the main menu. Here you can add new plants, edit existing plant information, and manage plant statuses.',
    },
    {
      question: 'How do I view system analytics?',
      answer:
        'System analytics can be accessed through the System Analytics screen. This provides real-time data about users, plants, and system performance.',
    },
    {
      question: 'How do I update my profile?',
      answer:
        'You can update your profile by going to the Profile screen and clicking the "Edit Profile" button. Here you can change your display name and profile picture.',
    },
  ];

  const supportContacts = [
    {
      title: 'Technical Support',
      email: 'support@hydra.com',
      phone: '+1 (555) 123-4567',
      hours: '24/7',
    },
    {
      title: 'Administrative Support',
      email: 'admin@hydra.com',
      phone: '+1 (555) 987-6543',
      hours: 'Mon-Fri, 9AM-5PM EST',
    },
  ];

  const toggleFaq = (index) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const handleContactPress = (type, value) => {
    if (type === 'email') {
      Linking.openURL(`mailto:${value}`);
    } else if (type === 'phone') {
      Linking.openURL(`tel:${value}`);
    }
  };

  const renderFaqItem = (faq, index) => (
    <TouchableOpacity
      key={index}
      style={styles.faqItem}
      onPress={() => toggleFaq(index)}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{faq.question}</Text>
        <Icon
          name={expandedFaq === index ? 'chevron-up' : 'chevron-down'}
          size={24}
          color={COLORS.gray}
        />
      </View>
      {expandedFaq === index && (
        <Text style={styles.faqAnswer}>{faq.answer}</Text>
      )}
    </TouchableOpacity>
  );

  const renderContactCard = (contact) => (
    <View key={contact.title} style={styles.contactCard}>
      <Text style={styles.contactTitle}>{contact.title}</Text>
      <View style={styles.contactInfo}>
        <Icon name="email" size={20} color={COLORS.adminPrimary} />
        <TouchableOpacity
          onPress={() => handleContactPress('email', contact.email)}>
          <Text style={styles.contactLink}>{contact.email}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.contactInfo}>
        <Icon name="phone" size={20} color={COLORS.adminPrimary} />
        <TouchableOpacity
          onPress={() => handleContactPress('phone', contact.phone)}>
          <Text style={styles.contactLink}>{contact.phone}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.contactInfo}>
        <Icon name="clock-outline" size={20} color={COLORS.adminPrimary} />
        <Text style={styles.contactText}>{contact.hours}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>Help Center</Text>
          <Text style={styles.subtitle}>
            Find answers to common questions and get support
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          {faqs.map(renderFaqItem)}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Support</Text>
          {supportContacts.map(renderContactCard)}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Documentation</Text>
          <TouchableOpacity style={styles.docButton}>
            <Icon name="file-document" size={24} color={COLORS.white} />
            <Text style={styles.docButtonText}>View Admin Guide</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.docButton}>
            <Icon name="video" size={24} color={COLORS.white} />
            <Text style={styles.docButtonText}>Watch Tutorial Videos</Text>
          </TouchableOpacity>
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
  header: {
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  title: {
    ...FONTS.h2,
    color: COLORS.adminPrimary,
    marginBottom: 4,
  },
  subtitle: {
    ...FONTS.body3,
    color: COLORS.gray,
  },
  section: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  faqItem: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    ...FONTS.body2,
    color: COLORS.black,
    flex: 1,
    marginRight: SIZES.base,
  },
  faqAnswer: {
    ...FONTS.body3,
    color: COLORS.gray,
    marginTop: SIZES.base,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  contactTitle: {
    ...FONTS.body2,
    color: COLORS.black,
    marginBottom: SIZES.base,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  contactLink: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    marginLeft: SIZES.base,
    textDecorationLine: 'underline',
  },
  contactText: {
    ...FONTS.body3,
    color: COLORS.gray,
    marginLeft: SIZES.base,
  },
  docButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.adminPrimary,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  docButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    marginLeft: SIZES.base,
  },
});

export default HelpCenter; 