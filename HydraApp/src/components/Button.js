import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, SIZES, SHADOWS, FONTS } from '../constants/theme';

const Button = ({
  title,
  onPress,
  type = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  // Determine button style based on type
  const getButtonStyle = () => {
    if (disabled) {
      return styles.disabledButton;
    }
    
    switch (type) {
      case 'primary':
        return styles.primaryButton;
      case 'secondary':
        return styles.secondaryButton;
      case 'outline':
        return styles.outlineButton;
      case 'danger':
        return styles.dangerButton;
      case 'success':
        return styles.successButton;
      case 'text':
        return styles.textButton;
      default:
        return styles.primaryButton;
    }
  };

  // Determine text style based on type
  const getTextStyle = () => {
    if (disabled) {
      return styles.disabledText;
    }

    switch (type) {
      case 'primary':
      case 'danger':
      case 'success':
        return styles.lightText;
      case 'secondary':
        return styles.darkText;
      case 'outline':
        return styles.primaryText;
      case 'text':
        return styles.primaryText;
      default:
        return styles.lightText;
    }
  };

  // Determine button size
  const getButtonSize = () => {
    switch (size) {
      case 'small':
        return styles.smallButton;
      case 'medium':
        return styles.mediumButton;
      case 'large':
        return styles.largeButton;
      default:
        return styles.mediumButton;
    }
  };

  // Determine text size
  const getTextSize = () => {
    switch (size) {
      case 'small':
        return styles.smallText;
      case 'medium':
        return styles.mediumText;
      case 'large':
        return styles.largeText;
      default:
        return styles.mediumText;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        getButtonStyle(),
        getButtonSize(),
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={disabled ? COLORS.gray : (type === 'outline' || type === 'text' ? COLORS.primary : COLORS.white)}
        />
      ) : (
        <Text
          style={[
            styles.text,
            getTextStyle(),
            getTextSize(),
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: SIZES.radiusMedium,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  // Button types
  primaryButton: {
    backgroundColor: COLORS.primary,
    ...SHADOWS.small,
  },
  secondaryButton: {
    backgroundColor: COLORS.primaryLight,
    ...SHADOWS.small,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  dangerButton: {
    backgroundColor: COLORS.danger,
    ...SHADOWS.small,
  },
  successButton: {
    backgroundColor: COLORS.success,
    ...SHADOWS.small,
  },
  textButton: {
    backgroundColor: 'transparent',
  },
  // Button sizes
  smallButton: {
    paddingVertical: SIZES.paddingSmall / 2,
    paddingHorizontal: SIZES.paddingSmall,
    minWidth: 80,
  },
  mediumButton: {
    paddingVertical: SIZES.paddingSmall,
    paddingHorizontal: SIZES.paddingMedium,
    minWidth: 120,
  },
  largeButton: {
    paddingVertical: SIZES.paddingMedium,
    paddingHorizontal: SIZES.paddingLarge,
    minWidth: 160,
  },
  // Text colors
  lightText: {
    color: COLORS.white,
  },
  darkText: {
    color: COLORS.textPrimary,
  },
  primaryText: {
    color: COLORS.primary,
  },
  // Text sizes
  smallText: {
    fontSize: FONTS.body3,
  },
  mediumText: {
    fontSize: FONTS.body2,
  },
  largeText: {
    fontSize: FONTS.body1,
  },
  // Disabled state
  disabledButton: {
    backgroundColor: '#D1D5DB', // Grey background
    borderColor: '#9CA3AF', // Slightly darker grey border
    opacity: 1,
    ...SHADOWS.none,
  },
  disabledText: {
    color: '#4B5563', // Darker grey text
  },
});

export default Button;
