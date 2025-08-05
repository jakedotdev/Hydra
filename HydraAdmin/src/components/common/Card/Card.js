import React from 'react';
import { View, StyleSheet } from 'react-native';

const Card = ({ children, style, variant = 'default' }) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'elevated':
        return styles.elevatedCard;
      case 'outlined':
        return styles.outlinedCard;
      default:
        return styles.defaultCard;
    }
  };

  return (
    <View style={[styles.card, getVariantStyles(), style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  defaultCard: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  elevatedCard: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  outlinedCard: {
    borderWidth: 1,
    borderColor: '#007AFF',
  },
});

export default Card; 