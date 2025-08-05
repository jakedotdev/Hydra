import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Easing,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { getUserPlants, getHistoricalData, subscribeAndStoreData } from '../../services/databaseService';
import { convertForDisplay } from '../../utils/measurementUtils';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

const ChartsScreen = () => {
  const { user } = useAuth();
  const [plants, setPlants] = useState([]);
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [timeRange, setTimeRange] = useState('day'); // 'day', 'week', 'month'
  const [historicalData, setHistoricalData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [currentChartIndex, setCurrentChartIndex] = useState(0);
  const scrollX = new Animated.Value(0);
  const chartScrollViewRef = React.useRef(null);
  const [showPlantDropdown, setShowPlantDropdown] = useState(false);
  const [formattedData, setFormattedData] = useState({
    temperature: [],
    moisture: [],
    light: [],
  });
  
  // Animation values for dropdown
  const dropdownAnimation = useRef(new Animated.Value(0)).current;
  const dropdownOpacity = useRef(new Animated.Value(0)).current;

  // Load user plants on component mount
  useEffect(() => {
    loadUserPlants();
  }, [user]);

  // Load historical data when plant or time range changes
  useEffect(() => {
    if (selectedPlant && selectedPlant.potId) {
      loadHistoricalData();
      
      // Subscribe to real-time updates
      const unsubscribe = subscribeAndStoreData(selectedPlant.potId, (data) => {
        // Update historical data with new point
        setHistoricalData(prevData => {
          const newData = [...prevData];
          const timestamp = new Date().toISOString();
          
          // Add new data point
          newData.push({
            soilMoisture: data.soilMoisture || 0,
            temperature: data.temperature || 0,
            humidity: data.humidity || 0,
            timestamp,
          });
          
          // Keep only data within the selected time range
          const now = new Date();
          let startTime;
          
          switch (timeRange) {
            case 'day':
              startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
              break;
            case 'week':
              startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              break;
            case 'month':
              startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
              break;
            default:
              startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          }
          
          // Filter and sort data
          return newData
            .filter(item => new Date(item.timestamp) >= startTime)
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        });
      });
      
      return () => unsubscribe();
    }
  }, [selectedPlant, timeRange]);

  // Add new useEffect for dropdown animation
  useEffect(() => {
    if (showPlantDropdown) {
      Animated.parallel([
        Animated.timing(dropdownAnimation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(dropdownOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(dropdownAnimation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(dropdownOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showPlantDropdown]);

  // Update the data formatting without measurement conversion
  useEffect(() => {
    const formatChartData = async () => {
      if (!historicalData) return;

      const formatted = {
        temperature: historicalData.map(data => ({
          ...data,
          value: `${data.temperature}°C`,
        })),
        moisture: historicalData.map(data => ({
          ...data,
          value: `${data.soilMoisture}%`,
        })),
        humidity: historicalData.map(data => ({
          ...data,
          value: `${data.humidity}%`,
        })),
      };

      setFormattedData(formatted);
    };

    formatChartData();
  }, [historicalData]);

  const loadUserPlants = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userPlants = await getUserPlants(user.uid);
      setPlants(userPlants);

      // Select first plant with a potId by default
      const plantWithPot = userPlants.find(plant => plant.potId);
      if (plantWithPot) {
        setSelectedPlant(plantWithPot);
      }
    } catch (error) {
      console.error('Error loading user plants:', error);
      setPlants([]);
    } finally {
      setLoading(false);
    }
  };

  const loadHistoricalData = async () => {
    if (!selectedPlant || !selectedPlant.potId) return;

    try {
      setChartLoading(true);
      const data = await getHistoricalData(selectedPlant.potId, timeRange);
      setHistoricalData(data);
    } catch (error) {
      console.error('Error loading historical data:', error);
      setHistoricalData([]);
    } finally {
      setChartLoading(false);
    }
  };

  // Process historical data for charts
  const processChartData = () => {
    if (historicalData.length === 0) {
      return {
        labels: ['No Data'],
        soilMoisture: [0],
        temperature: [0],
        humidity: [0],
      };
    }

    // Sort data by timestamp
    const sortedData = [...historicalData].sort((a, b) =>
      new Date(a.timestamp) - new Date(b.timestamp)
    );

    // Generate labels and data based on time range
    let labels = [];
    let soilMoisture = [];
    let temperature = [];
    let humidity = [];

    if (timeRange === 'day') {
      // For day view, group by hours (24 hours)
      const hourlyData = {};
      
      // Initialize all 24 hours
      for (let hour = 0; hour < 24; hour++) {
        hourlyData[hour] = {
          soilMoisture: [],
          temperature: [],
          humidity: [],
        };
      }

      // Group data by hour
      sortedData.forEach(item => {
        const hour = new Date(item.timestamp).getHours();
        hourlyData[hour].soilMoisture.push(item.soilMoisture);
        hourlyData[hour].temperature.push(item.temperature);
        hourlyData[hour].humidity.push(item.humidity);
      });

      // Create data points for each hour
      for (let hour = 0; hour < 24; hour++) {
        const hourData = hourlyData[hour];
        const formattedHour = hour % 12 || 12;
        const ampm = hour < 12 ? 'AM' : 'PM';
        labels.push(`${formattedHour}${ampm}`);
        
        if (hourData.soilMoisture.length > 0) {
          soilMoisture.push(hourData.soilMoisture.reduce((a, b) => a + b, 0) / hourData.soilMoisture.length);
          temperature.push(hourData.temperature.reduce((a, b) => a + b, 0) / hourData.temperature.length);
          humidity.push(hourData.humidity.reduce((a, b) => a + b, 0) / hourData.humidity.length);
        } else {
          soilMoisture.push(0);
          temperature.push(0);
          humidity.push(0);
        }
      }
    } else if (timeRange === 'week') {
      // For week view, group by days (Sunday to Saturday)
      const dailyData = {};
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      
      // Initialize all days
      for (let day = 0; day < 7; day++) {
        dailyData[day] = {
          soilMoisture: [],
          temperature: [],
          humidity: [],
        };
      }

      // Group data by day
      sortedData.forEach(item => {
        const day = new Date(item.timestamp).getDay();
        dailyData[day].soilMoisture.push(item.soilMoisture);
        dailyData[day].temperature.push(item.temperature);
        dailyData[day].humidity.push(item.humidity);
      });

      // Create data points for each day
      for (let day = 0; day < 7; day++) {
        const dayData = dailyData[day];
        labels.push(dayNames[day]);
        
        if (dayData.soilMoisture.length > 0) {
          soilMoisture.push(dayData.soilMoisture.reduce((a, b) => a + b, 0) / dayData.soilMoisture.length);
          temperature.push(dayData.temperature.reduce((a, b) => a + b, 0) / dayData.temperature.length);
          humidity.push(dayData.humidity.reduce((a, b) => a + b, 0) / dayData.humidity.length);
        } else {
          soilMoisture.push(0);
          temperature.push(0);
          humidity.push(0);
        }
      }
    } else {
      // For month view, group by weeks (4-5 weeks depending on the month)
      const weeklyData = {};
      const today = new Date();
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const totalDaysInMonth = lastDayOfMonth.getDate();
      
      // Calculate number of weeks needed (4 or 5)
      const firstDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const totalWeeks = Math.ceil((totalDaysInMonth + firstDayOfWeek) / 7);
      
      // Calculate week boundaries
      const weekBoundaries = [];
      let currentDate = new Date(firstDayOfMonth);
      
      for (let week = 1; week <= totalWeeks; week++) {
        const startDate = new Date(currentDate);
        const endDate = new Date(currentDate);
        
        // If it's the first week and doesn't start on Sunday, adjust the start date
        if (week === 1 && firstDayOfWeek > 0) {
          startDate.setDate(startDate.getDate() - firstDayOfWeek);
        }
        
        // Set end date to 6 days after start date, but don't exceed month end
        endDate.setDate(Math.min(startDate.getDate() + 6, totalDaysInMonth));
        
        weekBoundaries.push({
          startDate,
          endDate,
          weekNumber: week
        });
        
        // Move to next week's start
        currentDate = new Date(endDate);
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // Initialize weekly data with boundaries
      for (let week = 1; week <= totalWeeks; week++) {
        weeklyData[week] = {
          soilMoisture: [],
          temperature: [],
          humidity: [],
          startDate: weekBoundaries[week - 1].startDate,
          endDate: weekBoundaries[week - 1].endDate
        };
      }

      // Group data by week
      sortedData.forEach(item => {
        const date = new Date(item.timestamp);
        if (date >= firstDayOfMonth && date <= lastDayOfMonth) {
          // Find which week this data point belongs to
          for (let week = 1; week <= totalWeeks; week++) {
            if (date >= weeklyData[week].startDate && date <= weeklyData[week].endDate) {
              weeklyData[week].soilMoisture.push(item.soilMoisture);
              weeklyData[week].temperature.push(item.temperature);
              weeklyData[week].humidity.push(item.humidity);
              break;
            }
          }
        }
      });

      // Create data points for each week
      for (let week = 1; week <= totalWeeks; week++) {
        const weekData = weeklyData[week];
        const startDay = weekData.startDate.getDate();
        const endDay = weekData.endDate.getDate();
        
        // Format the label based on whether the week spans month boundaries
        let label;
        if (weekData.startDate.getMonth() !== weekData.endDate.getMonth()) {
          const startMonth = weekData.startDate.toLocaleString('default', { month: 'short' });
          const endMonth = weekData.endDate.toLocaleString('default', { month: 'short' });
          label = `Week ${week} (${startMonth} ${startDay}-${endMonth} ${endDay})`;
        } else {
          const month = weekData.startDate.toLocaleString('default', { month: 'short' });
          label = `Week ${week} (${month} ${startDay}-${endDay})`;
        }
        
        labels.push(label);
        
        if (weekData.soilMoisture.length > 0) {
          soilMoisture.push(weekData.soilMoisture.reduce((a, b) => a + b, 0) / weekData.soilMoisture.length);
          temperature.push(weekData.temperature.reduce((a, b) => a + b, 0) / weekData.temperature.length);
          humidity.push(weekData.humidity.reduce((a, b) => a + b, 0) / weekData.humidity.length);
        } else {
          soilMoisture.push(0);
          temperature.push(0);
          humidity.push(0);
        }
      }
    }

    return {
      labels: labels.length > 0 ? labels : ['No Data'],
      soilMoisture: soilMoisture.length > 0 ? soilMoisture : [0],
      temperature: temperature.length > 0 ? temperature : [0],
      humidity: humidity.length > 0 ? humidity : [0],
    };
  };

  const chartData = processChartData();

  // Chart configuration
  const chartConfig = {
    backgroundGradientFrom: COLORS.white,
    backgroundGradientTo: COLORS.white,
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: COLORS.primary,
    },
    propsForLabels: {
      fontSize: 8,
    },
    propsForBackgroundLines: {
      strokeDasharray: '', // Solid lines
    },
    propsForVerticalLabels: {
      rotation: 45,
      fontSize: 8,
      yOffset: 10,
      xOffset: -5,
    },
    propsForHorizontalLabels: {
      fontSize: 8,
      xOffset: 15,
    },
    formatYLabel: (value) => `${Math.round(value)}`,
    formatXLabel: (value) => {
      if (timeRange === 'month') {
        // Split the label into two parts
        const parts = value.split(' ');
        if (parts.length >= 4) {
          // Format: "Week X (Month DD-DD)" or "Week X (Month DD-Month DD)"
          const weekPart = parts.slice(0, 2).join(' '); // "Week X"
          const datePart = parts.slice(2).join(' '); // "(Month DD-DD)" or "(Month DD-Month DD)"
          return `${weekPart}\n${datePart}`;
        }
      }
      return value;
    },
  };

  // Calculate chart width based on screen width with minimum width
  const MIN_CHART_WIDTH = 300; // Minimum width in pixels
  const chartWidth = Math.max(MIN_CHART_WIDTH, width - (SIZES.paddingSmall * 4));

  const handleChartScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false }
  );

  const handlePrevChart = () => {
    if (currentChartIndex > 0) {
      Animated.timing(scrollX, {
        toValue: (currentChartIndex - 1) * chartWidth,
        duration: 300,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }).start(() => {
        chartScrollViewRef.current?.scrollTo({
          x: (currentChartIndex - 1) * chartWidth,
          animated: false
        });
        setCurrentChartIndex(currentChartIndex - 1);
      });
    }
  };

  const handleNextChart = () => {
    if (currentChartIndex < 2) {
      Animated.timing(scrollX, {
        toValue: (currentChartIndex + 1) * chartWidth,
        duration: 300,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }).start(() => {
        chartScrollViewRef.current?.scrollTo({
          x: (currentChartIndex + 1) * chartWidth,
          animated: false
        });
        setCurrentChartIndex(currentChartIndex + 1);
      });
    }
  };

  // Update the chart labels to use fixed units
  const getChartLabels = () => {
    return {
      temperature: 'Temperature (°C)',
      moisture: 'Soil Moisture (%)',
      humidity: 'Humidity (%)',
    };
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your plants...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (plants.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.success} barStyle="light-content" />
        <LinearGradient
          colors={[COLORS.success, '#81C784']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.headerTitle}>Sensor Charts</Text>
                <Text style={styles.headerSubtitle}>
                  Add plants with assigned pots to view sensor charts
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>
        <View style={styles.emptyContainer}>
          <Icon name="chart-line-variant" size={64} color={COLORS.gray400} />
          <Text style={styles.emptyTitle}>No Plants Found</Text>
          <Text style={styles.emptyDescription}>
            Add plants with assigned pots to view sensor charts
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.success} barStyle="light-content" />
      <LinearGradient
        colors={[COLORS.success, '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Sensor Charts</Text>
              {selectedPlant && (
                <Text style={styles.headerSubtitle}>
                  {selectedPlant.name} • {selectedPlant.potId}
                </Text>
              )}
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.plantSelector}>
          <Text style={styles.sectionTitle}>Select Plant</Text>
          <View style={styles.pickerWrapper}>
            <TouchableOpacity
              style={styles.pickerContainer}
              onPress={() => setShowPlantDropdown(true)}
            >
              <Text style={styles.pickerText}>
                {selectedPlant ? `${selectedPlant.name} ${selectedPlant.potId ? `(${selectedPlant.potId})` : ''}` : 'Select a plant'}
              </Text>
              <Icon name="chevron-down" size={20} color={COLORS.gray500} />
            </TouchableOpacity>

            <Animated.View 
              style={[
                styles.dropdownContainer,
                {
                  opacity: dropdownOpacity,
                  transform: [
                    {
                      translateY: dropdownAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-10, 0],
                      }),
                    },
                    {
                      scale: dropdownAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.95, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {showPlantDropdown && (
                <>
                  <View style={styles.dropdownHeader}>
                    <Text style={styles.dropdownTitle}>Select Plant</Text>
                    <TouchableOpacity
                      onPress={() => setShowPlantDropdown(false)}
                      style={styles.closeButton}
                    >
                      <Icon name="close" size={24} color={COLORS.gray500} />
                    </TouchableOpacity>
                  </View>
                  <ScrollView style={styles.dropdownList}>
                    {plants.filter(plant => plant.potId).map((plant) => (
                      <TouchableOpacity
                        key={plant.id}
                        style={[
                          styles.dropdownItem,
                          selectedPlant?.id === plant.id && styles.selectedDropdownItem
                        ]}
                        onPress={() => {
                          setSelectedPlant(plant);
                          setShowPlantDropdown(false);
                        }}
                      >
                        <View style={styles.dropdownItemContent}>
                          <Icon 
                            name="sprout" 
                            size={20} 
                            color={selectedPlant?.id === plant.id ? COLORS.success : COLORS.gray500} 
                          />
                          <Text style={[
                            styles.dropdownItemText,
                            selectedPlant?.id === plant.id && styles.selectedDropdownItemText
                          ]}>
                            {plant.name} {plant.potId ? `(${plant.potId})` : ''}
                          </Text>
                        </View>
                        {selectedPlant?.id === plant.id && (
                          <Icon name="check" size={20} color={COLORS.success} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}
            </Animated.View>
          </View>
        </View>

        <View style={styles.timeRangeSelector}>
          <TouchableOpacity
            style={[
              styles.timeRangeItem,
              timeRange === 'day' && styles.selectedTimeRangeItem,
            ]}
            onPress={() => setTimeRange('day')}
          >
            <Icon 
              name="clock-outline" 
              size={16} 
              color={timeRange === 'day' ? COLORS.white : COLORS.textSecondary} 
              style={styles.timeRangeIcon}
            />
            <Text
              style={[
                styles.timeRangeButtonText,
                timeRange === 'day' && styles.selectedTimeRangeButtonText
              ]}
            >
              Day
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.timeRangeItem,
              timeRange === 'week' && styles.selectedTimeRangeItem,
            ]}
            onPress={() => setTimeRange('week')}
          >
            <Icon 
              name="calendar-week" 
              size={16} 
              color={timeRange === 'week' ? COLORS.white : COLORS.textSecondary} 
              style={styles.timeRangeIcon}
            />
            <Text
              style={[
                styles.timeRangeButtonText,
                timeRange === 'week' && styles.selectedTimeRangeButtonText
              ]}
            >
              Week
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.timeRangeItem,
              timeRange === 'month' && styles.selectedTimeRangeItem,
            ]}
            onPress={() => setTimeRange('month')}
          >
            <Icon 
              name="calendar-month" 
              size={16} 
              color={timeRange === 'month' ? COLORS.white : COLORS.textSecondary} 
              style={styles.timeRangeIcon}
            />
            <Text
              style={[
                styles.timeRangeButtonText,
                timeRange === 'month' && styles.selectedTimeRangeButtonText
              ]}
            >
              Month
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chartsSection}>
          <Animated.ScrollView
            ref={chartScrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleChartScroll}
            scrollEventThrottle={16}
            decelerationRate="fast"
            snapToInterval={chartWidth}
            snapToAlignment="center"
            onMomentumScrollEnd={(event) => {
              const newIndex = Math.round(event.nativeEvent.contentOffset.x / chartWidth);
              setCurrentChartIndex(newIndex);
            }}
            contentContainerStyle={styles.chartsScrollContent}
          >
            <View style={[styles.chartContainer, { width: chartWidth }]}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>{getChartLabels().moisture}</Text>
                {chartLoading && <ActivityIndicator size="small" color={COLORS.primary} />}
              </View>
              {chartLoading ? (
                <View style={styles.chartLoadingContainer}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.chartLoadingText}>Loading chart data...</Text>
                </View>
              ) : (
                <View style={styles.chartWrapper}>
                  <LineChart
                    data={{
                      labels: chartData.labels,
                      datasets: [
                        {
                          data: chartData.soilMoisture,
                          color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
                          strokeWidth: 2,
                        },
                      ],
                    }}
                    width={chartWidth - SIZES.paddingMedium * 2}
                    height={220}
                    chartConfig={{
                      ...chartConfig,
                      color: (opacity = 1) => `rgba(33, 150, 243, ${opacity})`,
                    }}
                    bezier
                    style={[styles.chart, { paddingBottom: timeRange === 'month' ? 40 : 20 }]}
                    withInnerLines={true}
                    withOuterLines={true}
                    withVerticalLines={false}
                    withHorizontalLines={true}
                    withDots={true}
                    withShadow={false}
                    withVerticalLabels={true}
                    withHorizontalLabels={true}
                    fromZero={true}
                    segments={5}
                    yAxisLabel=""
                    yAxisSuffix="%"
                    yAxisInterval={1}
                  />
                  <Text style={styles.axisLabel}>Time</Text>
                </View>
              )}
            </View>

            <View style={[styles.chartContainer, { width: chartWidth }]}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>{getChartLabels().temperature}</Text>
                {chartLoading && <ActivityIndicator size="small" color={COLORS.primary} />}
              </View>
              {chartLoading ? (
                <View style={styles.chartLoadingContainer}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.chartLoadingText}>Loading chart data...</Text>
                </View>
              ) : (
                <View style={styles.chartWrapper}>
                  <LineChart
                    data={{
                      labels: chartData.labels,
                      datasets: [
                        {
                          data: chartData.temperature,
                          color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`,
                          strokeWidth: 2,
                        },
                      ],
                    }}
                    width={chartWidth - SIZES.paddingMedium * 2}
                    height={220}
                    chartConfig={{
                      ...chartConfig,
                      color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`,
                    }}
                    bezier
                    style={[styles.chart, { paddingBottom: timeRange === 'month' ? 40 : 20 }]}
                    withInnerLines={true}
                    withOuterLines={true}
                    withVerticalLines={false}
                    withHorizontalLines={true}
                    withDots={true}
                    withShadow={false}
                    withVerticalLabels={true}
                    withHorizontalLabels={true}
                    fromZero={true}
                    segments={5}
                    yAxisLabel=""
                    yAxisSuffix="°C"
                    yAxisInterval={1}
                  />
                  <Text style={styles.axisLabel}>Time</Text>
                </View>
              )}
            </View>

            <View style={[styles.chartContainer, { width: chartWidth }]}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>{getChartLabels().humidity}</Text>
                {chartLoading && <ActivityIndicator size="small" color={COLORS.primary} />}
              </View>
              {chartLoading ? (
                <View style={styles.chartLoadingContainer}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.chartLoadingText}>Loading chart data...</Text>
                </View>
              ) : (
                <View style={styles.chartWrapper}>
                  <LineChart
                    data={{
                      labels: chartData.labels,
                      datasets: [
                        {
                          data: chartData.humidity,
                          color: (opacity = 1) => `rgba(0, 188, 212, ${opacity})`,
                          strokeWidth: 2,
                        },
                      ],
                    }}
                    width={chartWidth - SIZES.paddingMedium * 2}
                    height={220}
                    chartConfig={{
                      ...chartConfig,
                      color: (opacity = 1) => `rgba(0, 188, 212, ${opacity})`,
                    }}
                    bezier
                    style={[styles.chart, { paddingBottom: timeRange === 'month' ? 40 : 20 }]}
                    withInnerLines={true}
                    withOuterLines={true}
                    withVerticalLines={false}
                    withHorizontalLines={true}
                    withDots={true}
                    withShadow={false}
                    withVerticalLabels={true}
                    withHorizontalLabels={true}
                    fromZero={true}
                    segments={5}
                    yAxisLabel=""
                    yAxisSuffix="%"
                    yAxisInterval={1}
                  />
                  <Text style={styles.axisLabel}>Time</Text>
                </View>
              )}
            </View>
          </Animated.ScrollView>

          <View style={styles.chartNavigation}>
            <TouchableOpacity
              style={[styles.navButton, currentChartIndex === 0 && styles.navButtonDisabled]}
              onPress={handlePrevChart}
              disabled={currentChartIndex === 0}
            >
              <Icon name="chevron-left" size={24} color={currentChartIndex === 0 ? COLORS.gray400 : COLORS.primary} />
            </TouchableOpacity>
            
            <View style={styles.paginationDots}>
              {[0, 1, 2].map((index) => (
                <View
                  key={index}
                  style={[
                    styles.paginationDot,
                    currentChartIndex === index && styles.paginationDotActive,
                  ]}
                />
              ))}
            </View>

            <TouchableOpacity
              style={[styles.navButton, currentChartIndex === 2 && styles.navButtonDisabled]}
              onPress={handleNextChart}
              disabled={currentChartIndex === 2}
            >
              <Icon name="chevron-right" size={24} color={currentChartIndex === 2 ? COLORS.gray400 : COLORS.primary} />
            </TouchableOpacity>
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
  headerGradient: {
    paddingTop: StatusBar.currentHeight,
  },
  header: {
    paddingHorizontal: SIZES.paddingLarge,
    paddingVertical: SIZES.paddingLarge,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    ...FONTS.h1,
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 24,
  },
  headerSubtitle: {
    ...FONTS.body3,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingLarge,
  },
  loadingText: {
    fontSize: FONTS.body1,
    color: COLORS.textSecondary,
    marginTop: SIZES.marginMedium,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingLarge,
  },
  emptyTitle: {
    fontSize: FONTS.h3,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SIZES.marginLarge,
    marginBottom: SIZES.marginSmall,
  },
  emptyDescription: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  scrollContent: {
    paddingBottom: SIZES.paddingLarge,
  },
  plantSelector: {
    padding: SIZES.paddingSmall,
  },
  sectionTitle: {
    fontSize: FONTS.h4,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  pickerWrapper: {
    position: 'relative',
    marginHorizontal: SIZES.marginMedium,
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.gray300,
    borderRadius: SIZES.radiusMedium,
    paddingHorizontal: SIZES.paddingMedium,
    paddingVertical: SIZES.paddingSmall,
    backgroundColor: COLORS.white,
  },
  pickerText: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    flex: 1,
  },
  dropdownContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    borderWidth: 1,
    borderColor: COLORS.gray300,
    marginTop: SIZES.marginSmall,
    zIndex: 1000,
    ...SHADOWS.medium,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.paddingMedium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
  },
  dropdownTitle: {
    fontSize: FONTS.h4,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: SIZES.paddingSmall,
  },
  dropdownList: {
    maxHeight: 300,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.paddingMedium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
  },
  selectedDropdownItem: {
    backgroundColor: COLORS.primaryLightest,
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dropdownItemText: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginSmall,
    flex: 1,
  },
  selectedDropdownItemText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  timeRangeSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: SIZES.paddingMedium,
    gap: SIZES.marginSmall,
  },
  timeRangeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingMedium,
    paddingVertical: SIZES.paddingSmall,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    ...SHADOWS.small,
  },
  selectedTimeRangeItem: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  timeRangeIcon: {
    marginRight: SIZES.marginSmall,
  },
  timeRangeButtonText: {
    fontSize: FONTS.body3,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  selectedTimeRangeButtonText: {
    color: COLORS.white,
  },
  chartsSection: {
    marginTop: SIZES.marginMedium,
  },
  chartsScrollContent: {
    paddingHorizontal: SIZES.paddingSmall,
  },
  chartContainer: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingMedium,
    marginHorizontal: SIZES.marginSmall,
    ...SHADOWS.small,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.marginMedium,
  },
  chartTitle: {
    fontSize: FONTS.h4,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  chartLoadingContainer: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartLoadingText: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    marginTop: SIZES.marginSmall,
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chart: {
    marginVertical: SIZES.marginSmall,
  },
  axisLabel: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    marginTop: SIZES.marginSmall,
    textAlign: 'center',
  },
  chartNavigation: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.paddingMedium,
    gap: SIZES.marginLarge,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  paginationDots: {
    flexDirection: 'row',
    gap: SIZES.marginSmall,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.lightGray,
  },
  paginationDotActive: {
    backgroundColor: COLORS.primary,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});

export default ChartsScreen;
