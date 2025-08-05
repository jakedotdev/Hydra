import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';

const Terms = () => {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>Terms of Service</Text>
          <Text style={styles.lastUpdated}>Last updated: March 15, 2024</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
          <Text style={styles.content}>
            By accessing and using the Hydra Admin Panel, you agree to be bound by
            these Terms of Service and all applicable laws and regulations. If you
            do not agree with any of these terms, you are prohibited from using or
            accessing this site.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Use License</Text>
          <Text style={styles.content}>
            Permission is granted to temporarily access the Hydra Admin Panel for
            administrative purposes only. This is the grant of a license, not a
            transfer of title, and under this license you may not:
          </Text>
          <View style={styles.list}>
            <Text style={styles.listItem}>
              • Modify or copy the materials
            </Text>
            <Text style={styles.listItem}>
              • Use the materials for any commercial purpose
            </Text>
            <Text style={styles.listItem}>
              • Attempt to decompile or reverse engineer any software
            </Text>
            <Text style={styles.listItem}>
              • Remove any copyright or other proprietary notations
            </Text>
            <Text style={styles.listItem}>
              • Transfer the materials to another person
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. User Responsibilities</Text>
          <Text style={styles.content}>
            As an administrator of the Hydra system, you are responsible for:
          </Text>
          <View style={styles.list}>
            <Text style={styles.listItem}>
              • Maintaining the confidentiality of your account
            </Text>
            <Text style={styles.listItem}>
              • All activities that occur under your account
            </Text>
            <Text style={styles.listItem}>
              • Ensuring proper use of administrative privileges
            </Text>
            <Text style={styles.listItem}>
              • Reporting any security breaches or suspicious activities
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Data Management</Text>
          <Text style={styles.content}>
            You agree to handle all user data in accordance with applicable data
            protection laws and regulations. This includes:
          </Text>
          <View style={styles.list}>
            <Text style={styles.listItem}>
              • Implementing appropriate security measures
            </Text>
            <Text style={styles.listItem}>
              • Respecting user privacy rights
            </Text>
            <Text style={styles.listItem}>
              • Maintaining accurate records
            </Text>
            <Text style={styles.listItem}>
              • Properly disposing of data when no longer needed
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. Disclaimer</Text>
          <Text style={styles.content}>
            The materials on the Hydra Admin Panel are provided on an 'as is'
            basis. Hydra makes no warranties, expressed or implied, and hereby
            disclaims and negates all other warranties including, without
            limitation, implied warranties or conditions of merchantability,
            fitness for a particular purpose, or non-infringement of intellectual
            property or other violation of rights.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. Limitations</Text>
          <Text style={styles.content}>
            In no event shall Hydra or its suppliers be liable for any damages
            (including, without limitation, damages for loss of data or profit, or
            due to business interruption) arising out of the use or inability to
            use the materials on the Hydra Admin Panel.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>7. Revisions</Text>
          <Text style={styles.content}>
            Hydra may revise these terms of service at any time without notice. By
            using the Hydra Admin Panel, you agree to be bound by the current
            version of these terms of service.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>8. Governing Law</Text>
          <Text style={styles.content}>
            These terms and conditions are governed by and construed in accordance
            with the laws of the jurisdiction in which Hydra operates, and you
            irrevocably submit to the exclusive jurisdiction of the courts in that
            location.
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
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  title: {
    ...FONTS.h2,
    color: COLORS.adminPrimary,
    marginBottom: 4,
  },
  lastUpdated: {
    ...FONTS.body3,
    color: COLORS.gray,
  },
  section: {
    padding: SIZES.padding,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  content: {
    ...FONTS.body3,
    color: COLORS.black,
    lineHeight: 24,
    marginBottom: SIZES.base,
  },
  list: {
    marginLeft: SIZES.padding,
  },
  listItem: {
    ...FONTS.body3,
    color: COLORS.black,
    marginBottom: SIZES.base,
  },
});

export default Terms; 