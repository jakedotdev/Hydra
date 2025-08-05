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
  Dimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

const AdminHelp = ({ navigation }) => {
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [expandedCategory, setExpandedCategory] = useState(null);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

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
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const helpCategories = [
    {
      title: 'Getting Started',
      icon: 'rocket-launch',
      color: '#4ECDC4',
      items: [
        {
          question: 'How do I add a new admin?',
          answer: 'Go to Admin Permissions screen and use the "Add New Admin" section. Enter the email address and click "Add Admin".',
        },
        {
          question: 'How do I manage user permissions?',
          answer: 'Navigate to the Permissions screen where you can toggle various admin permissions for different roles.',
        },
      ],
    },
    {
      title: 'User Management',
      icon: 'account-group',
      color: '#FF6B35',
      items: [
        {
          question: 'How do I view all users?',
          answer: 'Go to User Management screen to see all registered users, their roles, and activity status.',
        },
        {
          question: 'Can I edit user roles?',
          answer: 'Yes, you can change user roles from the User Management screen by tapping the edit button.',
        },
      ],
    },
    {
      title: 'System Settings',
      icon: 'cog',
      color: '#45B7D1',
      items: [
        {
          question: 'How do I configure notifications?',
          answer: 'Go to Admin Settings and toggle the notification preferences according to your needs.',
        },
        {
          question: 'How do I enable dark mode?',
          answer: 'In Admin Settings, find the Appearance section and toggle the Dark Mode switch.',
        },
      ],
    },
    {
      title: 'Troubleshooting',
      icon: 'wrench',
      color: '#96CEB4',
      items: [
        {
          question: 'What if I can\'t log in?',
          answer: 'Check your email and password. If the issue persists, contact support at support@hydraiot.com',
        },
        {
          question: 'How do I reset my password?',
          answer: 'Use the "Forgot Password" option on the login screen or contact your system administrator.',
        },
      ],
    },
  ];

  const quickActions = [
    {
      title: 'Contact Support',
      description: 'Get immediate help',
      icon: 'email',
      color: '#4ECDC4',
      onPress: () => navigation.navigate('AdminSupport'),
    },
    {
      title: 'System Status',
      description: 'Check system health',
      icon: 'heart-pulse',
      color: '#FF6B35',
      onPress: () => Alert.alert('System Status', 'All systems operational'),
    },
    {
      title: 'Documentation',
      description: 'Read full guide',
      icon: 'book-open',
      color: '#45B7D1',
      onPress: () => navigation.navigate('AdminDocumentation'),
    },
  ];

  const toggleFaq = (categoryIndex, itemIndex) => {
    const faqKey = `${categoryIndex}-${itemIndex}`;
    setExpandedFaq(expandedFaq === faqKey ? null : faqKey);
  };

  const renderFaqItem = (item, itemIndex, categoryIndex) => (
    <Animated.View
      key={`${categoryIndex}-${itemIndex}`}
      style={[
        styles.faqItem,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.faqQuestion}
        onPress={() => toggleFaq(categoryIndex, itemIndex)}
        activeOpacity={0.7}
      >
        <Text style={styles.faqQuestionText}>{item.question}</Text>
        <Icon
          name={expandedFaq === `${categoryIndex}-${itemIndex}` ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={COLORS.gray}
        />
      </TouchableOpacity>
      {expandedFaq === `${categoryIndex}-${itemIndex}` && (
        <Animated.View
          style={[
            styles.faqAnswer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.faqAnswerText}>{item.answer}</Text>
        </Animated.View>
      )}
    </Animated.View>
  );

  const renderCategory = (category, categoryIndex) => (
    <Animated.View
      key={category.title}
      style={[
        styles.category,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <View style={styles.categoryHeader}>
        <View style={[styles.categoryIcon, { backgroundColor: category.color + '20' }]}>
          <Icon name={category.icon} size={24} color={category.color} />
        </View>
        <Text style={styles.categoryTitle}>{category.title}</Text>
      </View>
      {category.items.map((item, itemIndex) => renderFaqItem(item, itemIndex, categoryIndex))}
    </Animated.View>
  );

  const renderQuickAction = (action) => (
    <TouchableOpacity
      key={action.title}
      style={styles.quickActionCard}
      onPress={action.onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.quickActionIcon, { backgroundColor: action.color + '20' }]}>
        <Icon name={action.icon} size={24} color={action.color} />
      </View>
      <View style={styles.quickActionContent}>
        <Text style={styles.quickActionTitle}>{action.title}</Text>
        <Text style={styles.quickActionDescription}>{action.description}</Text>
      </View>
      <Icon name="chevron-right" size={20} color={COLORS.gray} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Enhanced Header with Gradient */}
        <LinearGradient
          colors={[COLORS.adminPrimary, '#6BBF76']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <Animated.View
            style={[
              styles.headerContent,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Help Center</Text>
              <Text style={styles.headerSubtitle}>Find answers and support</Text>
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Quick Actions */}
        <Animated.View
          style={[
            styles.quickActionsSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          {quickActions.map(renderQuickAction)}
        </Animated.View>

        {/* FAQ Categories */}
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          {helpCategories.map(renderCategory)}
        </View>

        {/* Contact Section */}
        <Animated.View
          style={[
            styles.contactSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.contactCard}>
            <Icon name="headset" size={48} color={COLORS.adminPrimary} />
            <Text style={styles.contactTitle}>Still Need Help?</Text>
            <Text style={styles.contactDescription}>
              Our support team is available 24/7 to assist you with any questions or issues.
            </Text>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={() => navigation.navigate('AdminSupport')}
              activeOpacity={0.7}
            >
              <Icon name="email" size={20} color={COLORS.white} />
              <Text style={styles.contactButtonText}>Contact Support</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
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
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    ...FONTS.h2,
    color: COLORS.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    ...FONTS.body3,
    color: COLORS.white,
    opacity: 0.9,
  },
  quickActionsSection: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h4,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  quickActionCard: {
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
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  quickActionContent: {
    flex: 1,
  },
  quickActionTitle: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: 4,
  },
  quickActionDescription: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.gray,
  },
  content: {
    padding: SIZES.padding,
  },
  category: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: SIZES.base * 2,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.base * 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  categoryTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
  },
  faqItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.base * 2,
  },
  faqQuestionText: {
    flex: 1,
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginRight: SIZES.base * 2,
  },
  faqAnswer: {
    padding: SIZES.base * 2,
    paddingTop: 0,
  },
  faqAnswerText: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.gray,
    lineHeight: 22,
  },
  contactSection: {
    padding: SIZES.padding,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SIZES.base * 3,
    alignItems: 'center',
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  contactTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginTop: SIZES.base * 2,
    marginBottom: SIZES.base,
  },
  contactDescription: {
    ...FONTS.body3,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: SIZES.base * 2,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.base * 3,
    paddingVertical: SIZES.base * 2,
    borderRadius: SIZES.radius,
  },
  contactButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    marginLeft: SIZES.base,
  },
});

export default AdminHelp; 