import { useState, useEffect } from 'react';
import { View, Text, Slider } from 'react-native';
import { COLORS } from '../../constants/colors';

const WateringScreen = ({ route, navigation }) => {
  const [wateringVolume, setWateringVolume] = useState(0);
  const [formattedVolume, setFormattedVolume] = useState('');

  useEffect(() => {
    const updateFormattedVolume = async () => {
      if (!wateringVolume) return;
      setFormattedVolume(`${wateringVolume} ml`);
    };

    updateFormattedVolume();
  }, [wateringVolume]);

  const handleVolumeChange = (value) => {
    setWateringVolume(value);
  };

  return (
    <View style={styles.volumeContainer}>
      <Text style={styles.volumeLabel}>Watering Volume</Text>
      <Text style={styles.volumeValue}>{formattedVolume}</Text>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={1000}
        value={wateringVolume}
        onValueChange={handleVolumeChange}
        minimumTrackTintColor={COLORS.primary}
        maximumTrackTintColor={COLORS.gray}
        thumbTintColor={COLORS.primary}
      />
    </View>
  );
}; 