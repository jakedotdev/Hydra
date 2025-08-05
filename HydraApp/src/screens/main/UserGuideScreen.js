import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';

const UserGuideScreen = ({ navigation }) => {
  const sections = [
    {
      id: '1',
      title: 'Getting Started',
      icon: 'rocket-launch',
      content: [
        {
          subtitle: 'Setting Up Your Account',
          text: 'Create an account using your email address. You can add your profile picture and customize your settings in the Profile section.',
        },
        {
          subtitle: 'Adding Your First Plant',
          text: 'Tap the "+" button on the home screen to add a new plant. You can either scan a plant tag, search our database, or manually enter plant details.',
        },
        {
          subtitle: 'Connecting Sensors',
          text: 'Follow the on-screen instructions to connect your Hydra sensors. Make sure your device\'s Bluetooth is enabled and the sensor is within range.',
        },
      ],
    },
    {
      id: '2',
      title: 'Plant Care Basics',
      icon: 'watering-can',
      content: [
        {
          subtitle: 'Understanding Watering Needs',
          text: 'Each plant has unique watering requirements. Hydra analyzes soil moisture, light levels, and temperature to provide personalized watering schedules.',
        },
        {
          subtitle: 'Reading Plant Health Indicators',
          text: 'Monitor your plant\'s health through the dashboard. Green indicators mean optimal conditions, while yellow or red indicate attention is needed.',
        },
        {
          subtitle: 'Setting Up Notifications',
          text: 'Enable notifications in Settings to receive alerts for watering schedules, plant health warnings, and care reminders.',
        },
      ],
    },
    {
      id: '3',
      title: 'Advanced Features',
      icon: 'chart-line',
      content: [
        {
          subtitle: 'Using Analytics',
          text: 'Access detailed charts and graphs in the Analytics tab to track your plant\'s growth, watering patterns, and environmental conditions over time.',
        },
        {
          subtitle: 'Plant History',
          text: 'View your plant\'s complete care history, including watering events, health changes, and maintenance activities.',
        },
        {
          subtitle: 'Sharing and Exporting Data',
          text: 'Share your plant care journey with friends or export data for detailed analysis. Access these features in the plant details screen.',
        },
      ],
    },
    {
      id: '4',
      title: 'Tips & Best Practices',
      icon: 'lightbulb',
      content: [
        {
          subtitle: 'Optimal Sensor Placement',
          text: 'Place sensors at root level for accurate moisture readings. Keep them away from direct sunlight and water sources.',
        },
        {
          subtitle: 'Seasonal Adjustments',
          text: 'Remember to adjust your plant care routine based on seasonal changes. Hydra will help you adapt to changing conditions.',
        },
        {
          subtitle: 'Troubleshooting Common Issues',
          text: 'If you notice unusual readings, check sensor placement and battery levels. Visit the Troubleshooting section for detailed guides.',
        },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>User Guide</Text>
      </View>

      <ScrollView style={styles.content}>
        {sections.map((section) => (
          <View key={section.id} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name={section.icon} size={32} color={COLORS.primary} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>

            {section.content.map((item, index) => (
              <View key={index} style={styles.contentItem}>
                <Text style={styles.subtitle}>{item.subtitle}</Text>
                <Text style={styles.text}>{item.text}</Text>
              </View>
            ))}
          </View>
        ))}

        <View style={styles.helpSection}>
          <Text style={styles.helpTitle}>Need More Help?</Text>
          <Text style={styles.helpText}>
            If you need additional assistance, please visit our FAQ section or contact our support team.
          </Text>
          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => navigation.navigate('ContactSupport')}
          >
            <Text style={styles.helpButtonText}>Contact Support</Text>
            <Icon name="arrow-right" size={20} color={COLORS.white} />
          </TouchableOpacity>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  sectionTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginMedium,
  },
  contentItem: {
    marginBottom: SIZES.marginLarge,
  },
  subtitle: {
    fontSize: FONTS.body1,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  text: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  helpSection: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: SIZES.radiusLarge,
    padding: SIZES.paddingLarge,
    marginBottom: SIZES.marginLarge,
  },
  helpTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  helpText: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginLarge,
  },
  helpButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingMedium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpButtonText: {
    color: COLORS.white,
    fontSize: FONTS.body2,
    fontWeight: '600',
    marginRight: SIZES.marginSmall,
  },
});

export default UserGuideScreen; 