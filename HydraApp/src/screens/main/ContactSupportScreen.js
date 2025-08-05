import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import Input from '../../components/Input';
import Button from '../../components/Button';

const ContactSupportScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    category: '',
  });

  const categories = [
    'Technical Issue',
    'Account Problem',
    'Plant Care Question',
    'Feature Request',
    'Bug Report',
    'Other',
  ];

  const handleSubmit = async () => {
    if (!formData.subject || !formData.message || !formData.category) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement support ticket submission
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulated API call
      Alert.alert(
        'Success',
        'Your support request has been submitted. We will get back to you soon.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to submit support request. Please try again.');
    } finally {
      setLoading(false);
    }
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
        <Text style={styles.title}>Contact Support</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.infoContainer}>
          <Icon name="message-text" size={48} color={COLORS.primary} />
          <Text style={styles.infoTitle}>How can we help you?</Text>
          <Text style={styles.infoText}>
            Our support team is here to assist you with any questions or issues you may have.
            Please fill out the form below and we'll get back to you as soon as possible.
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Subject"
            placeholder="Brief description of your issue"
            value={formData.subject}
            onChangeText={(text) => setFormData({ ...formData, subject: text })}
            leftIcon="format-title"
          />

          <View style={styles.categoryContainer}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryGrid}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryButton,
                    formData.category === category && styles.categoryButtonSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, category })}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      formData.category === category && styles.categoryTextSelected,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Input
            label="Message"
            placeholder="Describe your issue in detail"
            value={formData.message}
            onChangeText={(text) => setFormData({ ...formData, message: text })}
            leftIcon="message-text"
            multiline
            numberOfLines={6}
            style={styles.messageInput}
          />

          <Button
            title="Submit Request"
            onPress={handleSubmit}
            loading={loading}
            style={styles.submitButton}
          />
        </View>

        <View style={styles.contactInfo}>
          <Text style={styles.contactTitle}>Other Ways to Reach Us</Text>
          <View style={styles.contactItem}>
            <Icon name="email" size={24} color={COLORS.primary} />
            <Text style={styles.contactText}>support@hydra.com</Text>
          </View>
          <View style={styles.contactItem}>
            <Icon name="phone" size={24} color={COLORS.primary} />
            <Text style={styles.contactText}>+1 (555) 123-4567</Text>
          </View>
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
  infoContainer: {
    alignItems: 'center',
    marginBottom: SIZES.marginLarge,
  },
  infoTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: SIZES.marginMedium,
    marginBottom: SIZES.marginSmall,
  },
  infoText: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  form: {
    marginBottom: SIZES.marginLarge,
  },
  categoryContainer: {
    marginBottom: SIZES.marginLarge,
  },
  label: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SIZES.marginSmall,
  },
  categoryButton: {
    paddingHorizontal: SIZES.paddingMedium,
    paddingVertical: SIZES.paddingSmall,
    borderRadius: SIZES.radiusSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    margin: SIZES.marginSmall,
  },
  categoryButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: FONTS.body3,
    color: COLORS.textPrimary,
  },
  categoryTextSelected: {
    color: COLORS.white,
  },
  messageInput: {
    height: 120,
    textAlignVertical: 'top',
  },
  submitButton: {
    marginTop: SIZES.marginLarge,
  },
  contactInfo: {
    marginTop: SIZES.marginLarge,
    paddingTop: SIZES.paddingLarge,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  contactTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginMedium,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginMedium,
  },
  contactText: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    marginLeft: SIZES.marginMedium,
  },
});

export default ContactSupportScreen; 