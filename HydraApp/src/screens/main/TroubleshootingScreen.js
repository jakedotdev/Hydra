import React, { useState } from 'react';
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

const TroubleshootingScreen = ({ navigation }) => {
  const [expandedId, setExpandedId] = useState(null);

  const issues = [
    {
      id: '1',
      category: 'Sensor Issues',
      icon: 'wifi',
      problems: [
        {
          title: 'Sensor Not Connecting',
          solution: [
            'Ensure Bluetooth is enabled on your device',
            'Check if the sensor is within range (within 30 feet)',
            'Verify the sensor battery is charged',
            'Try restarting the app and the sensor',
            'If the issue persists, try resetting the sensor by holding the power button for 10 seconds',
          ],
        },
        {
          title: 'Inaccurate Readings',
          solution: [
            'Check sensor placement (should be at root level)',
            'Ensure sensor is not exposed to direct sunlight',
            'Verify the sensor is not too close to water sources',
            'Clean the sensor surface if dirty',
            'Calibrate the sensor through the app settings',
          ],
        },
      ],
    },
    {
      id: '2',
      category: 'App Issues',
      icon: 'cellphone',
      problems: [
        {
          title: 'App Not Responding',
          solution: [
            'Force close and restart the app',
            'Clear app cache and data',
            'Check for app updates',
            'Ensure your device has sufficient storage',
            'Try uninstalling and reinstalling the app',
          ],
        },
        {
          title: 'Notifications Not Working',
          solution: [
            'Check notification permissions in device settings',
            'Verify notification settings in the app',
            'Ensure your device is not in Do Not Disturb mode',
            'Check if the app is allowed to run in the background',
            'Try toggling notifications off and on in the app',
          ],
        },
      ],
    },
    {
      id: '3',
      category: 'Plant Care Issues',
      icon: 'flower',
      problems: [
        {
          title: 'Watering Schedule Issues',
          solution: [
            'Verify plant type and requirements are correctly set',
            'Check if environmental conditions are properly configured',
            'Ensure sensor readings are accurate',
            'Review and adjust watering frequency in plant settings',
            'Consider seasonal adjustments to the schedule',
          ],
        },
        {
          title: 'Plant Health Warnings',
          solution: [
            'Check soil moisture levels',
            'Verify light exposure is appropriate',
            'Ensure temperature is within the plant\'s range',
            'Look for signs of pests or disease',
            'Adjust care routine based on plant\'s specific needs',
          ],
        },
      ],
    },
    {
      id: '4',
      category: 'Account Issues',
      icon: 'account',
      problems: [
        {
          title: 'Login Problems',
          solution: [
            'Verify your email and password',
            'Check your internet connection',
            'Try resetting your password',
            'Clear app cache and data',
            'Contact support if the issue persists',
          ],
        },
        {
          title: 'Data Sync Issues',
          solution: [
            'Check your internet connection',
            'Ensure you\'re logged in',
            'Try manually syncing data',
            'Clear app cache',
            'Log out and log back in',
          ],
        },
      ],
    },
  ];

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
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
        <Text style={styles.title}>Troubleshooting</Text>
      </View>

      <ScrollView style={styles.content}>
        {issues.map((category) => (
          <View key={category.id} style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Icon name={category.icon} size={32} color={COLORS.primary} />
              <Text style={styles.categoryTitle}>{category.category}</Text>
            </View>

            {category.problems.map((problem, index) => (
              <TouchableOpacity
                key={index}
                style={styles.problemItem}
                onPress={() => toggleExpand(`${category.id}-${index}`)}
              >
                <View style={styles.problemHeader}>
                  <Text style={styles.problemTitle}>{problem.title}</Text>
                  <Icon
                    name={expandedId === `${category.id}-${index}` ? 'chevron-up' : 'chevron-down'}
                    size={24}
                    color={COLORS.primary}
                  />
                </View>

                {expandedId === `${category.id}-${index}` && (
                  <View style={styles.solutionContainer}>
                    {problem.solution.map((step, stepIndex) => (
                      <View key={stepIndex} style={styles.solutionStep}>
                        <Icon name="check-circle" size={20} color={COLORS.success} />
                        <Text style={styles.solutionText}>{step}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <View style={styles.helpSection}>
          <Text style={styles.helpTitle}>Still Need Help?</Text>
          <Text style={styles.helpText}>
            If you couldn't find a solution to your problem, our support team is here to help.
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
  categorySection: {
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
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  categoryTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginMedium,
  },
  problemItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: SIZES.paddingMedium,
  },
  problemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  problemTitle: {
    fontSize: FONTS.body1,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flex: 1,
    marginRight: SIZES.marginMedium,
  },
  solutionContainer: {
    marginTop: SIZES.marginMedium,
    paddingTop: SIZES.paddingMedium,
  },
  solutionStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  solutionText: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginLeft: SIZES.marginSmall,
    flex: 1,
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

export default TroubleshootingScreen; 