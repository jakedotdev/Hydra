import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, SHADOWS } from '../../../constants/theme';

/**
 * Reusable card-style menu item, matching the modern look used in HydraApp.
 * Props:
 *  - icon (string) : MaterialCommunityIcons name.
 *  - title (string)
 *  - subtitle (string) : Optional secondary text.
 *  - color (string) : Tint & icon color.
 *  - onPress (function)
 */
const MenuCard = ({ icon, title, subtitle, color = COLORS.adminPrimary, onPress }) => {
  const backgroundTint = color + '15'; // 0x15 ≈ 8% opacity.

  return (
    <TouchableOpacity
      style={[styles.card, SHADOWS.medium]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.iconContainer, { backgroundColor: backgroundTint }]}>
        <Icon name={icon} size={24} color={color} />
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      <Icon name="chevron-right" size={24} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.paddingMedium,
    paddingHorizontal: SIZES.paddingMedium,
    borderRadius: SIZES.radiusLarge,
    marginHorizontal: SIZES.marginMedium,
    backgroundColor: COLORS.card,
    marginBottom: SIZES.marginSmall,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.marginMedium,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: SIZES.body3,
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    color: COLORS.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: SIZES.body4,
    color: COLORS.textSecondary,
  },
});

export default MenuCard;
