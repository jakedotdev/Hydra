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

const AdminSupport = ({ navigation }) => {
  const supportOptions = [
    {
      title: 'Technical Issues',
      description: 'Report bugs, crashes, or technical problems',
      icon: 'bug',
      color: '#FF6B6B',
      onPress: () => {
        // Handle technical support
      },
    },
    {
      title: 'Feature Requests',
      description: 'Suggest new features or improvements',
      icon: 'lightbulb',
      color: '#4ECDC4',
      onPress: () => {
        // Handle feature requests
      },
    },
    {
      title: 'Account Issues',
      description: 'Problems with login, permissions, or account access',
      icon: 'account-cog',
      color: '#45B7D1',
      onPress: () => {
        // Handle account issues
      },
    },
    {
      title: 'Data & Privacy',
      description: 'Questions about data handling and privacy',
      icon: 'shield-lock',
      color: '#96CEB4',
      onPress: () => {
        // Handle privacy questions
      },
    },
  ];

  const renderSupportOption = (option, index) => (
    <TouchableOpacity
      key={index}
      style={styles.supportOption}
      onPress={option.onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: option.color + '20' }]}>
        <Icon name={option.icon} size={24} color={option.color} />
      </View>
      <View style={styles.optionContent}>
        <Text style={styles.optionTitle}>{option.title}</Text>
        <Text style={styles.optionDescription}>{option.description}</Text>
      </View>
      <Icon name="chevron-right" size={20} color={COLORS.gray} />
    </TouchableOpacity>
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
              <Text style={styles.headerTitle}>Support Center</Text>
              <Text style={styles.headerSubtitle}>How can we help you?</Text>
            </View>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Support Options */}
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>What do you need help with?</Text>
          {supportOptions.map(renderSupportOption)}

          {/* Contact Information */}
          <View style={styles.contactSection}>
            <Text style={styles.contactTitle}>Direct Contact</Text>
            <View style={styles.contactItem}>
              <Icon name="email" size={20} color={COLORS.adminPrimary} />
              <Text style={styles.contactText}>support@hydraiot.com</Text>
            </View>
            <View style={styles.contactItem}>
              <Icon name="phone" size={20} color={COLORS.adminPrimary} />
              <Text style={styles.contactText}>+1 (555) 123-4567</Text>
            </View>
            <View style={styles.contactItem}>
              <Icon name="clock" size={20} color={COLORS.adminPrimary} />
              <Text style={styles.contactText}>24/7 Support Available</Text>
            </View>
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
  headerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  supportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: 12,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    lineHeight: 16,
  },
  contactSection: {
    marginTop: SIZES.base * 3,
    padding: SIZES.base * 2,
    backgroundColor: COLORS.lightBackground,
    borderRadius: SIZES.radius,
  },
  contactTitle: {
    ...FONTS.h4,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  contactText: {
    ...FONTS.body3,
    color: COLORS.black,
    marginLeft: SIZES.base,
  },
});

export default AdminSupport; 