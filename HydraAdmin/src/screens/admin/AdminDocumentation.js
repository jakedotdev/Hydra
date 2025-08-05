import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import LinearGradient from 'react-native-linear-gradient';

const AdminDocumentation = ({ navigation }) => {
  const [expandedSection, setExpandedSection] = useState(null);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  React.useEffect(() => {
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const documentationSections = [
    {
      title: 'Getting Started',
      icon: 'rocket-launch',
      color: '#4ECDC4',
      content: [
        {
          subtitle: 'Welcome to Hydra Admin',
          text: 'Hydra Admin is a comprehensive administrative dashboard for managing the Hydra IoT smart plant management system. This guide will help you understand all features and capabilities.',
        },
        {
          subtitle: 'System Overview',
          text: 'The system consists of four main areas: Dashboard (overview and analytics), Users (user management), Pots (plant monitoring), and Admin Settings (system configuration).',
        },
        {
          subtitle: 'First Steps',
          text: '1. Review the Dashboard to understand system status\n2. Check User Management for account oversight\n3. Monitor Pots for plant health\n4. Configure Admin Settings as needed',
        },
      ],
    },
    {
      title: 'Dashboard Management',
      icon: 'view-dashboard',
      color: '#FF6B35',
      content: [
        {
          subtitle: 'Overview Panel',
          text: 'The dashboard provides real-time insights into system performance, user activity, and plant health metrics. Key metrics include total users, active admins, total pots, and system health indicators.',
        },
        {
          subtitle: 'Quick Actions',
          text: 'From the dashboard, you can quickly access user management, pot monitoring, and system settings. Use the navigation tabs at the bottom for seamless switching between sections.',
        },
        {
          subtitle: 'Analytics',
          text: 'View detailed analytics including user growth, pot health trends, and system performance metrics. Data is updated in real-time for accurate decision making.',
        },
      ],
    },
    {
      title: 'User Management',
      icon: 'account-group',
      color: '#45B7D1',
      content: [
        {
          subtitle: 'User Overview',
          text: 'The Users screen displays all registered users with their roles, status, and activity information. You can view, edit, and manage user accounts from this central location.',
        },
        {
          subtitle: 'Adding Users',
          text: 'To add a new user, click the "+" button in the Users screen. Enter the required information including email, name, and role assignment.',
        },
        {
          subtitle: 'Role Management',
          text: 'Users can be assigned different roles: Regular User, Admin, or Super Admin. Each role has specific permissions and access levels within the system.',
        },
        {
          subtitle: 'User Actions',
          text: 'Available actions include editing user information, changing roles, deactivating accounts, and viewing detailed user activity logs.',
        },
      ],
    },
    {
      title: 'Pot Monitoring',
      icon: 'flower',
      color: '#96CEB4',
      content: [
        {
          subtitle: 'Pot Overview',
          text: 'The Pots screen shows all connected smart plant pots with real-time sensor data including temperature, soil moisture, humidity, and watering status.',
        },
        {
          subtitle: 'Health Monitoring',
          text: 'Each pot displays health indicators: Optimal (green), Needs Attention (yellow), Critical (red), and Unresponsive (gray). Monitor these regularly for plant care.',
        },
        {
          subtitle: 'Sensor Data',
          text: 'View detailed sensor readings including temperature (°C), soil moisture (%), humidity (%), and last watering time. Data updates automatically every 30 seconds.',
        },
        {
          subtitle: 'Pot Management',
          text: 'You can add new pots, remove inactive ones, and view detailed analytics for each pot. The system automatically tracks watering schedules and plant health trends.',
        },
      ],
    },
    {
      title: 'Admin Settings',
      icon: 'cog',
      color: '#A78BFA',
      content: [
        {
          subtitle: 'System Configuration',
          text: 'Access comprehensive system settings including notifications, appearance, data sync preferences, analytics, and security configurations.',
        },
        {
          subtitle: 'Permission Management',
          text: 'Configure admin permissions for different user roles. Control access to user management, pot monitoring, system settings, and administrative functions.',
        },
        {
          subtitle: 'Security Settings',
          text: 'Manage security logs, enable debug mode, configure backup settings, and monitor system access. All security events are logged for audit purposes.',
        },
        {
          subtitle: 'Data Management',
          text: 'Configure data sync settings, backup preferences, and analytics collection. Ensure data integrity and compliance with privacy regulations.',
        },
      ],
    },
    {
      title: 'Support & Help',
      icon: 'help-circle',
      color: '#FF9500',
      content: [
        {
          subtitle: 'Help Center',
          text: 'Access the comprehensive help center with FAQs, troubleshooting guides, and step-by-step tutorials for all system features.',
        },
        {
          subtitle: 'Contact Support',
          text: 'Get direct support through the Contact Support feature. Submit detailed reports with screenshots and descriptions for technical issues.',
        },
        {
          subtitle: 'Documentation',
          text: 'This documentation provides complete guidance for all system features. Refer to specific sections for detailed instructions on each function.',
        },
        {
          subtitle: 'System Status',
          text: 'Check real-time system status including server health, service availability, and maintenance schedules. Stay informed about system performance.',
        },
      ],
    },
    {
      title: 'Best Practices',
      icon: 'star',
      color: '#FF6B6B',
      content: [
        {
          subtitle: 'Regular Monitoring',
          text: 'Check the dashboard daily for system overview, review user activity weekly, and monitor pot health continuously for optimal plant care.',
        },
        {
          subtitle: 'User Management',
          text: 'Regularly review user accounts, update roles as needed, and maintain accurate user information. Monitor for suspicious activity.',
        },
        {
          subtitle: 'Data Backup',
          text: 'Enable automatic backups and regularly verify backup integrity. Store backup data securely and test restoration procedures.',
        },
        {
          subtitle: 'Security',
          text: 'Use strong passwords, enable two-factor authentication, regularly review access logs, and keep the system updated with latest security patches.',
        },
      ],
    },
  ];

  const toggleSection = (index) => {
    setExpandedSection(expandedSection === index ? null : index);
  };

  const renderSection = (section, index) => (
    <Animated.View
      key={section.title}
      style={[
        styles.section,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={() => toggleSection(index)}
        activeOpacity={0.7}
      >
        <View style={styles.sectionHeaderLeft}>
          <View style={[styles.sectionIcon, { backgroundColor: section.color + '20' }]}>
            <Icon name={section.icon} size={24} color={section.color} />
          </View>
          <Text style={styles.sectionTitle}>{section.title}</Text>
        </View>
        <Icon
          name={expandedSection === index ? 'chevron-up' : 'chevron-down'}
          size={24}
          color={COLORS.gray}
        />
      </TouchableOpacity>
      
      {expandedSection === index && (
        <Animated.View
          style={[
            styles.sectionContent,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {section.content.map((item, itemIndex) => (
            <View key={itemIndex} style={styles.contentItem}>
              <Text style={styles.contentSubtitle}>{item.subtitle}</Text>
              <Text style={styles.contentText}>{item.text}</Text>
            </View>
          ))}
        </Animated.View>
      )}
    </Animated.View>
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
              <Text style={styles.headerTitle}>Documentation</Text>
              <Text style={styles.headerSubtitle}>Complete Hydra Admin Guide</Text>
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
            <Icon name="book-open" size={48} color={COLORS.adminPrimary} />
            <Text style={styles.introTitle}>Hydra Admin Documentation</Text>
            <Text style={styles.introText}>
              Welcome to the complete guide for the Hydra Admin system. This documentation covers all features, best practices, and troubleshooting tips.
            </Text>
          </View>

          {documentationSections.map(renderSection)}

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerTitle}>Need More Help?</Text>
            <Text style={styles.footerText}>
              If you need additional assistance, please contact our support team or visit the Help Center for more resources.
            </Text>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={() => navigation.navigate('AdminSupport')}
            >
              <Icon name="email" size={20} color={COLORS.white} />
              <Text style={styles.contactButtonText}>Contact Support</Text>
            </TouchableOpacity>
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
  introSection: {
    alignItems: 'center',
    backgroundColor: COLORS.lightBackground,
    padding: SIZES.base * 3,
    borderRadius: 12,
    marginBottom: SIZES.base * 3,
  },
  introTitle: {
    fontSize: 20,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginTop: SIZES.base * 2,
    marginBottom: SIZES.base,
  },
  introText: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    textAlign: 'center',
    lineHeight: 20,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: SIZES.base * 2,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.base * 2,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
  },
  sectionContent: {
    padding: SIZES.base * 2,
    paddingTop: 0,
  },
  contentItem: {
    marginBottom: SIZES.base * 2,
  },
  contentSubtitle: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: SIZES.base,
  },
  contentText: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    lineHeight: 20,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: SIZES.base * 3,
    marginTop: SIZES.base * 2,
  },
  footerTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  footerText: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    textAlign: 'center',
    marginBottom: SIZES.base * 2,
    lineHeight: 20,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.base * 2,
    paddingVertical: SIZES.base,
    borderRadius: 12,
  },
  contactButtonText: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.white,
    marginLeft: SIZES.base,
  },
});

export default AdminDocumentation; 