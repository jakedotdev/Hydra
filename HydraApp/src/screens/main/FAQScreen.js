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

const FAQScreen = ({ navigation }) => {
  const [expandedId, setExpandedId] = useState(null);

  const faqs = [
    {
      id: '1',
      question: 'How does Hydra monitor my plants?',
      answer: 'Hydra uses advanced sensors to monitor soil moisture, light levels, and temperature. The app analyzes this data to provide personalized watering recommendations and alerts you when your plants need attention.',
    },
    {
      id: '2',
      question: 'How often should I water my plants?',
      answer: 'Watering frequency depends on various factors including plant type, pot size, soil type, and environmental conditions. Hydra analyzes these factors and provides personalized watering schedules for each of your plants.',
    },
    {
      id: '3',
      question: 'Can I use Hydra with any type of plant?',
      answer: 'Yes! Hydra supports a wide variety of indoor and outdoor plants. The app includes a comprehensive plant database with specific care instructions for different species.',
    },
    {
      id: '4',
      question: 'How do I add a new plant to my collection?',
      answer: 'To add a new plant, tap the "+" button on the home screen, select "Add Plant", and follow the guided setup process. You can either scan a plant tag, search our database, or manually enter plant details.',
    },
    {
      id: '5',
      question: 'What if I miss a watering?',
      answer: 'Don\'t worry! Hydra will notify you if you miss a watering and provide guidance on how to help your plant recover. The app will also adjust future watering schedules based on your plant\'s condition.',
    },
    {
      id: '6',
      question: 'How accurate are the watering recommendations?',
      answer: 'Our recommendations are based on scientific research and real-time environmental data. However, we recommend monitoring your plants and adjusting the schedule based on their specific needs and your local conditions.',
    },
    {
      id: '7',
      question: 'Can I share my plant care data with others?',
      answer: 'Yes! You can share your plant care journey with friends and family through the app. You can also export your plant care history and recommendations.',
    },
    {
      id: '8',
      question: 'How do I troubleshoot sensor issues?',
      answer: 'If you experience sensor issues, try these steps: 1) Ensure the sensor is properly connected, 2) Check the battery level, 3) Verify the sensor is within range of your device, 4) Restart the app. If problems persist, contact our support team.',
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
        <Text style={styles.title}>Frequently Asked Questions</Text>
      </View>

      <ScrollView style={styles.content}>
        {faqs.map((faq) => (
          <TouchableOpacity
            key={faq.id}
            style={styles.faqItem}
            onPress={() => toggleExpand(faq.id)}
          >
            <View style={styles.questionContainer}>
              <Text style={styles.question}>{faq.question}</Text>
              <Icon
                name={expandedId === faq.id ? 'chevron-up' : 'chevron-down'}
                size={24}
                color={COLORS.primary}
              />
            </View>
            {expandedId === faq.id && (
              <Text style={styles.answer}>{faq.answer}</Text>
            )}
          </TouchableOpacity>
        ))}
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
  faqItem: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingLarge,
    marginBottom: SIZES.paddingMedium,
    bottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  questionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  question: {
    fontSize: FONTS.body1,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flex: 1,
    marginRight: SIZES.marginMedium,
  },
  answer: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginTop: SIZES.marginMedium,
    lineHeight: 22,
  },
});

export default FAQScreen; 