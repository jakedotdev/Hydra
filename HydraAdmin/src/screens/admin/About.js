import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  SafeAreaView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';

const About = () => {
  const handleLinkPress = (url) => {
    Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Image
            source={require('../../assets/images/hydra-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Hydra Admin</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About Hydra</Text>
          <Text style={styles.description}>
            Hydra is a comprehensive plant management system designed to help users
            monitor and maintain their plants effectively. The admin panel provides
            powerful tools for managing users, plants, and system operations.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Icon name="account-group" size={24} color={COLORS.adminPrimary} />
              <Text style={styles.featureText}>User Management</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="flower" size={24} color={COLORS.adminPrimary} />
              <Text style={styles.featureText}>Plant Database</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="chart-line" size={24} color={COLORS.adminPrimary} />
              <Text style={styles.featureText}>Analytics Dashboard</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="shield-check" size={24} color={COLORS.adminPrimary} />
              <Text style={styles.featureText}>Security Controls</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <TouchableOpacity
            style={styles.contactItem}
            onPress={() => handleLinkPress('mailto:contact@hydra.com')}>
            <Icon name="email" size={24} color={COLORS.adminPrimary} />
            <Text style={styles.contactText}>contact@hydra.com</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.contactItem}
            onPress={() => handleLinkPress('https://hydra.com')}>
            <Icon name="web" size={24} color={COLORS.adminPrimary} />
            <Text style={styles.contactText}>www.hydra.com</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal</Text>
          <TouchableOpacity
            style={styles.legalItem}
            onPress={() => handleLinkPress('https://hydra.com/privacy')}>
            <Text style={styles.legalText}>Privacy Policy</Text>
            <Icon name="chevron-right" size={24} color={COLORS.gray} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.legalItem}
            onPress={() => handleLinkPress('https://hydra.com/terms')}>
            <Text style={styles.legalText}>Terms of Service</Text>
            <Icon name="chevron-right" size={24} color={COLORS.gray} />
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.copyright}>
            © 2024 Hydra. All rights reserved.
          </Text>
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
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: SIZES.base,
  },
  title: {
    ...FONTS.h2,
    color: COLORS.adminPrimary,
    marginBottom: 4,
  },
  version: {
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
  description: {
    ...FONTS.body3,
    color: COLORS.gray,
    lineHeight: 24,
  },
  featureList: {
    marginTop: SIZES.base,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  featureText: {
    ...FONTS.body3,
    color: COLORS.black,
    marginLeft: SIZES.base,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  contactText: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    marginLeft: SIZES.base,
    textDecorationLine: 'underline',
  },
  legalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  legalText: {
    ...FONTS.body3,
    color: COLORS.black,
  },
  footer: {
    padding: SIZES.padding,
    alignItems: 'center',
  },
  copyright: {
    ...FONTS.body3,
    color: COLORS.gray,
  },
});

export default About; 