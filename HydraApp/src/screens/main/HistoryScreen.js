import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Platform,
  Alert,
  Animated,
  Dimensions,
  RefreshControl,
  Pressable,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { getUserPlants, subscribeToWateringHistory, deleteWateringHistory, deleteAllWateringHistory } from '../../services/databaseService';
import moment from 'moment';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Swipeable } from 'react-native-gesture-handler';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

const HistoryScreen = ({ route, navigation }) => {
  const { user } = useAuth();
  const [plants, setPlants] = useState([]);
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ITEMS_PER_PAGE = 4;

  // Filter states
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
    endDate: new Date(),
    method: null,
    limit: ITEMS_PER_PAGE,
    sortBy: 'date',
    sortOrder: 'desc',
  });

  // Date picker states
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

  // Animation values
  const scrollY = new Animated.Value(0);
  const headerScale = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [1, 0.95],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [1, 0.9],
    extrapolate: 'clamp',
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, -20],
    extrapolate: 'clamp',
  });

  // Modal animation
  const modalTranslateY = new Animated.Value(0);
  const modalOpacity = new Animated.Value(0);

  // New animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const swipeableRefs = useRef(new Map()).current;

  const [showPlantDropdown, setShowPlantDropdown] = useState(false);

  // Animation values for dropdown
  const dropdownAnimation = useRef(new Animated.Value(0)).current;
  const dropdownOpacity = useRef(new Animated.Value(0)).current;

  // Keep track of all available item IDs
  const [allItemIds, setAllItemIds] = useState(new Set());

  // Add a ref to track if we're in selection mode
  const isSelectionMode = useRef(false);
  // Add a ref to track unique items
  const uniqueItemsRef = useRef(new Map());

  // Add a ref to track deleted items
  const deletedItemsRef = useRef(new Set());

  // Update allItemIds whenever history changes
  useEffect(() => {
    setAllItemIds(new Set(history.map(item => item.id)));
  }, [history]);

  // Helper functions
  const getMethodIcon = useCallback((method) => {
    switch (method) {
      case 'manual':
        return 'hand-water';
      case 'automatic':
        return 'water-pump';
      case 'interval':
        return 'clock-outline';
      default:
        return 'water';
    }
  }, []);

  const getMethodText = useCallback((method) => {
    switch (method) {
      case 'manual':
        return 'Manual';
      case 'automatic':
        return 'Automatic';
      case 'interval':
        return 'Interval';
      case 'scheduled':
        return 'Scheduled';
      case null:
        return 'All';
      default:
        return 'Unknown';
    }
  }, []);

  const formatDate = useCallback((timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    return moment(date).format('MMM D, YYYY h:mm A');
  }, []);

  const formatDuration = useCallback((duration) => {
    if (!duration) return 'N/A';
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes}m ${seconds}s`;
  }, []);

  const formatVolume = useCallback((volume) => {
    if (!volume) return 'N/A';
    return `${volume}ml`;
  }, []);

  // Helper functions for status and method icons/colors
  const getStatusIcon = useCallback((status) => {
    switch (status) {
      case 'completed':
        return 'check-circle';
      case 'in_progress':
        return 'clock-outline';
      case 'failed':
        return 'alert-circle';
      default:
        return 'help-circle';
    }
  }, []);

  const getStatusColor = useCallback((status) => {
    switch (status) {
      case 'completed':
        return COLORS.success;
      case 'in_progress':
        return COLORS.warning;
      case 'failed':
        return COLORS.error;
      default:
        return COLORS.gray;
    }
  }, []);

  useEffect(() => {
    if (showFilters) {
      Animated.parallel([
        Animated.timing(modalTranslateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(modalTranslateY, {
          toValue: 100,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(modalOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showFilters]);

  useEffect(() => {
    loadUserPlants();
  }, [user]);

  useEffect(() => {
    if (!user?.uid || !selectedPlant?.id) {
      setHistory([]);
      setLoading(false);
      return;
    }

    console.log('Filters changed, updating subscription:', {
      userId: user.uid,
      plantId: selectedPlant.id,
      potId: selectedPlant.potId,
      startDate: filters.startDate.toISOString(),
      endDate: filters.endDate.toISOString(),
      ...filters
    });

    const unsubscribe = subscribeToWateringHistory(
      user.uid,
      {
        plantId: selectedPlant?.id || null,
        potId: selectedPlant?.potId || null,
        startDate: filters.startDate,
        endDate: filters.endDate,
        method: filters.method,
        limit: ITEMS_PER_PAGE,
        page: 1, // Reset to first page when filters change
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      },
      (newHistory, hasMoreRecords) => {
        console.log('Received snapshot with', newHistory.length, 'documents');
        
        // Filter out deleted items first
        const filteredHistory = newHistory.filter(item => !deletedItemsRef.current.has(item.id));
        
        // Use a Map to ensure unique records by ID
        const uniqueItems = new Map();
        
        // Add new items, skipping any that are marked as deleted
        filteredHistory.forEach(item => {
          if (!uniqueItems.has(item.id)) {
            uniqueItems.set(item.id, item);
          }
        });
        
        // Convert Map to array and sort based on filters
        let sortedHistory = Array.from(uniqueItems.values());
        
        // Apply sorting
        if (filters.sortBy === 'date') {
          sortedHistory.sort((a, b) => {
            const dateA = new Date(a.startTime);
            const dateB = new Date(b.startTime);
            return filters.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
          });
        } else if (filters.sortBy === 'method') {
          sortedHistory.sort((a, b) => {
            const methodA = a.method || '';
            const methodB = b.method || '';
            return filters.sortOrder === 'asc' 
              ? methodA.localeCompare(methodB)
              : methodB.localeCompare(methodA);
          });
        }
        
        setHistory(sortedHistory);
        setHasMore(hasMoreRecords);
        setLoading(false);
        console.log('Processed history items:', sortedHistory.length);
      }
    );

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user?.uid, selectedPlant?.id, filters, ITEMS_PER_PAGE]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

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

  // Helper to get selected items count
  const getSelectedCount = useCallback(() => {
    return selectedItems.length;
  }, [selectedItems]);

  // Helper to check if an item is selected
  const isItemSelected = useCallback((itemId) => {
    return selectedItems.includes(itemId);
  }, [selectedItems]);

  // Update selection mode when selections change
  useEffect(() => {
    isSelectionMode.current = selectedItems.length > 0;
  }, [selectedItems]);

  // Add a function to check if there are any selected items
  const hasSelectedItems = useCallback(() => {
    return selectedItems.length > 0;
  }, [selectedItems]);

  // Modify the handleSelectItem function to maintain selection state
  const handleSelectItem = useCallback((itemId) => {
    setSelectedItems(prevSelected => {
      const newSelected = prevSelected.includes(itemId)
        ? prevSelected.filter(id => id !== itemId)
        : [...prevSelected, itemId];
      
      // Update select all state based on new selection
      setSelectAll(newSelected.length === history.length);
      
      return newSelected;
    });
  }, [history.length]);

  // Modify the handleSelectAll function
  const handleSelectAll = useCallback(() => {
    setSelectAll(prevSelectAll => {
      const newSelectAll = !prevSelectAll;
      setSelectedItems(newSelectAll ? history.map(item => item.id) : []);
      return newSelectAll;
    });
  }, [history]);

  // Modify the handleDeleteSelected function
  const handleDeleteSelected = useCallback(async () => {
    if (!hasSelectedItems()) return;

    Alert.alert(
      'Delete Selected Records',
      `Are you sure you want to delete ${selectedItems.length} watering record${selectedItems.length > 1 ? 's' : ''}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            setSelectedItems([]);
            setSelectAll(false);
          }
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              await Promise.all(
                selectedItems.map(id => deleteWateringHistory(user.uid, id))
              );
              setSelectedItems([]);
              setSelectAll(false);
              Alert.alert(
                'Success',
                `Successfully deleted ${selectedItems.length} watering record${selectedItems.length > 1 ? 's' : ''}.`
              );
            } catch (error) {
              console.error('Error deleting watering history:', error);
              Alert.alert(
                'Error',
                'Failed to delete watering records. Please try again.'
              );
            } finally {
              setDeleting(false);
            }
          }
        }
      ],
      { cancelable: true }
    );
  }, [selectedItems, hasSelectedItems, user.uid]);

  const loadMoreHistory = useCallback(async () => {
    if (!hasMore || loadingMore || !selectedPlant) return;

    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const newHistory = await subscribeToWateringHistory(
        user.uid,
        {
          ...filters,
          plantId: selectedPlant.id,
          potId: selectedPlant.potId,
          page: nextPage,
          limit: ITEMS_PER_PAGE
        },
        (newData) => {
          if (newData.length > 0) {
            setHistory(prev => {
              const updatedHistory = [...prev, ...newData];
              
              // If select all is active, add new items to selection
              if (selectAll) {
                console.log('Select all active, adding new items to selection');
                setSelectedItems(prevSelected => {
                  const newIds = newData.map(item => item.id);
                  const newSelected = [...prevSelected, ...newIds];
                  console.log('Updated selection with new items:', newSelected);
                  return newSelected;
                });
              }
              
              return updatedHistory;
            });
            setHasMore(newData.length === ITEMS_PER_PAGE);
            setPage(nextPage);
          } else {
            setHasMore(false);
          }
          setLoadingMore(false);
        }
      );
      return () => {
        if (newHistory) {
          newHistory();
        }
      };
    } catch (error) {
      console.error('Error loading more history:', error);
      Alert.alert('Error', 'Failed to load more history');
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, selectedPlant, page, user?.uid, filters, selectAll]);

  const handleEndReached = () => {
    if (!loadingMore && hasMore) {
      loadMoreHistory();
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    setHasMore(true);
    try {
      await loadUserPlants();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const loadUserPlants = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userPlants = await getUserPlants(user.uid);
      console.log('Loaded user plants:', userPlants);
      setPlants(userPlants);
      if (userPlants.length > 0 && !selectedPlant) {
        // Find the first plant that has a potId
        const plantWithPot = userPlants.find(plant => plant.potId);
        console.log('Found plant with pot:', plantWithPot);
        if (plantWithPot) {
          setSelectedPlant(plantWithPot);
        }
      }
    } catch (error) {
      console.error('Error loading user plants:', error);
      setPlants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (event, selectedDate, isStartDate) => {
    if (!selectedDate) return;
    
    const currentDate = isStartDate ? filters.startDate : filters.endDate;
    const newDate = new Date(selectedDate);
    
    // Preserve the existing time
    if (currentDate) {
      newDate.setHours(currentDate.getHours());
      newDate.setMinutes(currentDate.getMinutes());
    } else {
      // Set default time if no current date
      newDate.setHours(0);
      newDate.setMinutes(0);
    }
    
    setFilters(prev => ({
      ...prev,
      [isStartDate ? 'startDate' : 'endDate']: newDate
    }));

    // Close the picker on Android after selection
    if (Platform.OS === 'android') {
      if (isStartDate) {
        setShowStartDatePicker(false);
        if (selectedDate) {
          setShowStartTimePicker(true);
        }
      } else {
        setShowEndDatePicker(false);
        if (selectedDate) {
          setShowEndTimePicker(true);
        }
      }
    }
  };

  const handleTimeChange = (event, selectedTime, isStartTime) => {
    if (!selectedTime) return;
    
    const currentDate = isStartTime ? filters.startDate : filters.endDate;
    if (!currentDate) return;
    
    const newDate = new Date(currentDate);
    newDate.setHours(selectedTime.getHours());
    newDate.setMinutes(selectedTime.getMinutes());
    
    setFilters(prev => ({
      ...prev,
      [isStartTime ? 'startDate' : 'endDate']: newDate
    }));

    // Close the picker on Android after selection
    if (Platform.OS === 'android') {
      if (isStartTime) {
        setShowStartTimePicker(false);
      } else {
        setShowEndTimePicker(false);
      }
    }
  };

  const handleDeleteAll = async () => {
    if (!selectedPlant || !user) return;

    Alert.alert(
      'Delete All History',
      `Are you sure you want to delete all watering history for ${selectedPlant.name}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAllWateringHistory(user.uid, selectedPlant.id);
              Alert.alert('Success', 'All watering history has been deleted.');
            } catch (error) {
              console.error('Error deleting all history:', error);
              Alert.alert('Error', 'Failed to delete watering history. Please try again.');
            }
          },
        },
      ],
    );
  };

  const handleDeleteItem = (item) => {
    Alert.alert(
      'Delete History',
      'Are you sure you want to delete this watering record?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await deleteWateringHistory(user.uid, item.id);
              setHistory(history.filter(h => h.id !== item.id));
              Alert.alert('Success', 'Watering record has been deleted.');
            } catch (error) {
              console.error('Error deleting history:', error);
              Alert.alert('Error', 'Failed to delete watering record. Please try again.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderRightActions = (item) => {
    return (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => handleDeleteItem(item)}
      >
        <Icon name="delete" size={24} color={COLORS.white} />
      </TouchableOpacity>
    );
  };

  const handleBulkDelete = useCallback(async () => {
    if (!user?.uid || selectedItems.length === 0) return;

    setDeleting(true);
    try {
      // Add items to deleted set before deletion
      selectedItems.forEach(id => deletedItemsRef.current.add(id));

      // Delete items in parallel
      const deletePromises = selectedItems.map(id => 
        deleteWateringHistory(user.uid, id)
      );
      await Promise.all(deletePromises);

      // Clear selections after successful deletion
      setSelectedItems([]);
      setSelectAll(false);
      setShowDeleteConfirm(false);

      // Remove deleted items from history immediately
      setHistory(prevHistory => 
        prevHistory.filter(item => !deletedItemsRef.current.has(item.id))
      );

      // Clear deleted items set after a delay
      setTimeout(() => {
        deletedItemsRef.current.clear();
      }, 5000); // Clear after 5 seconds to ensure subscription updates are processed

    } catch (error) {
      console.error('Error deleting items:', error);
      Alert.alert('Error', 'Failed to delete items. Please try again.');
      // Remove items from deleted set if deletion failed
      selectedItems.forEach(id => deletedItemsRef.current.delete(id));
    } finally {
      setDeleting(false);
    }
  }, [user?.uid, selectedItems]);

  const renderBulkDeleteHeader = () => {
    return (
      <View style={styles.bulkDeleteHeader}>
        <View style={styles.selectAllContainer}>
          <TouchableOpacity
            style={styles.checkbox}
            onPress={handleSelectAll}
          >
            <Icon
              name={selectAll ? "checkbox-marked" : "checkbox-blank-outline"}
              size={24}
              color={selectAll ? COLORS.success : COLORS.gray500}
            />
            <Text style={styles.selectAllText}>
              Select All
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderFloatingDeleteButton = () => {
    if (!hasSelectedItems()) return null;

    return (
      <Animated.View 
        style={[
          styles.floatingDeleteButton,
          {
            transform: [
              {
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [100, 0],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.floatingDeleteButtonContent, deleting && styles.deleteButtonDisabled]}
          onPress={() => {
            Alert.alert(
              'Delete Selected Records',
              `Are you sure you want to delete ${selectedItems.length} watering record${selectedItems.length > 1 ? 's' : ''}?`,
              [
                {
                  text: 'Cancel',
                  style: 'cancel'
                },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: handleBulkDelete
                }
              ]
            );
          }}
          disabled={deleting}
        >
          <Icon name="delete" size={24} color={COLORS.white} />
          <Text style={styles.floatingDeleteButtonText}>
            Delete ({selectedItems.length})
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderDeleteConfirmationModal = () => (
    <Modal
      visible={showDeleteConfirm}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowDeleteConfirm(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.deleteConfirmModal}>
          <View style={styles.deleteConfirmHeader}>
            <Icon name="alert-circle" size={32} color={COLORS.warning} />
            <Text style={styles.deleteConfirmTitle}>Delete Records</Text>
          </View>
          <Text style={styles.deleteConfirmText}>
            Are you sure you want to delete {selectedItems.length} watering record(s)?
            This action cannot be undone.
          </Text>
          <View style={styles.deleteConfirmActions}>
            <TouchableOpacity
              style={[styles.deleteConfirmButton, styles.cancelButton]}
              onPress={() => setShowDeleteConfirm(false)}
              disabled={deleting}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.deleteConfirmButton, styles.confirmDeleteButton]}
              onPress={handleBulkDelete}
              disabled={deleting || selectedItems.length === 0}
            >
              {deleting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Icon name="delete" size={20} color={COLORS.white} />
                  <Text style={styles.confirmDeleteButtonText}>Delete</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Memoize the key extractor to ensure unique keys
  const keyExtractor = useCallback((item) => {
    // Use a combination of id, timestamp, and a hash of the item's data
    const itemHash = JSON.stringify({
      id: item.id,
      startTime: item.startTime,
      status: item.status,
      method: item.method
    });
    return `history_${item.id}_${itemHash}`;
  }, []);

  // Memoize the render item function with improved card design
  const renderHistoryItem = useCallback(({ item }) => {
    const isSelected = isItemSelected(item.id);
    const statusColor = getStatusColor(item.status);
    const statusText = item.status === 'completed' ? 'Completed' : 
                      item.status === 'in_progress' ? 'In Progress' : 
                      item.status === 'failed' ? 'Failed' : 'Unknown';
    
    return (
      <Swipeable
        ref={ref => swipeableRefs.set(item.id, ref)}
        renderRightActions={() => renderRightActions(item)}
        rightThreshold={40}
      >
        <TouchableOpacity
          style={[
            styles.historyCard,
            isSelected && styles.selectedHistoryCard
          ]}
          onPress={() => handleSelectItem(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.historyCardContent}>
            {/* Header Section */}
            <View style={styles.historyCardHeader}>
              <View style={styles.historyCardTitleContainer}>
                <View style={styles.methodIconContainer}>
                  <Icon 
                    name={getMethodIcon(item.method)} 
                    size={20} 
                    color={COLORS.primary} 
                  />
                </View>
                <View style={styles.titleContainer}>
                  <Text style={styles.historyCardTitle}>
                    {formatDate(item.timestamp)}
                  </Text>
                  <Text style={styles.historyCardSubtitle}>
                    {getMethodText(item.method)}
                  </Text>
                </View>
              </View>
              <View style={styles.historyCardSelection}>
                {isSelected ? (
                  <Icon name="check-circle" size={24} color={COLORS.primary} />
                ) : (
                  <Icon name="circle-outline" size={24} color={COLORS.gray} />
                )}
              </View>
            </View>

            {/* Status Section */}
            <View style={[styles.statusContainer, { backgroundColor: `${statusColor}15` }]}>
              <Icon 
                name={getStatusIcon(item.status)} 
                size={16} 
                color={statusColor} 
              />
              <Text style={[styles.statusText, { color: statusColor }]}>
                {statusText}
              </Text>
            </View>

            {/* Details Section */}
            <View style={styles.detailsContainer}>
              <View style={styles.detailItem}>
                <Icon name="clock-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.detailText}>
                  {formatDuration(item.duration)}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Icon name="water-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.detailText}>
                  {formatVolume(item.volume)}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  }, [isItemSelected, handleSelectItem, getMethodIcon, getStatusIcon, getStatusColor, formatDate, formatDuration, formatVolume, getMethodText]);

  // Memoize the getItemLayout function for better performance
  const getItemLayout = useCallback((data, index) => ({
    length: 120, // Approximate height of each item
    offset: 120 * index,
    index,
  }), []);

  const renderEmptyState = () => {
    if (!selectedPlant) {
      return (
        <View style={styles.emptyContainer}>
          <Icon name="sprout-outline" size={64} color={COLORS.gray400} />
          <Text style={styles.emptyTitle}>No Plants Found</Text>
          <Text style={styles.emptyText}>
            Add plants to view their watering history
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Icon name="water-outline" size={64} color={COLORS.gray400} />
        <Text style={styles.emptyTitle}>No History Found</Text>
        <Text style={styles.emptyText}>
          No watering history found for {selectedPlant.name}
        </Text>
      </View>
    );
  };

  const renderHeader = useCallback(() => {
    return (
      <LinearGradient
        colors={[COLORS.success, '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>History</Text>
              <Text style={styles.headerSubtitle}>
                {selectedPlant ? `${selectedPlant.name} • ${selectedPlant.potId}` : 'View your watering history'}
              </Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setShowFilters(true)}
              >
                <Icon name="filter-variant" size={20} color={COLORS.white} />
                <Text style={styles.filterButtonText}>Filter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </LinearGradient>
    );
  }, [setShowFilters, selectedPlant]);

  const renderPlantSelector = () => (
    <View style={styles.plantSelector}>
      <View style={styles.plantSelectorHeader}>
        <Text style={styles.sectionTitle}>Select Plant</Text>
        <View style={styles.plantCountBadge}>
          <Text style={styles.plantCountText}>{plants.length}</Text>
        </View>
      </View>
      <View style={styles.pickerWrapper}>
        <TouchableOpacity
          style={styles.plantSelectorButton}
          onPress={() => setShowPlantDropdown(true)}
        >
          <View style={styles.plantSelectorContent}>
            <Icon name="sprout" size={20} color={COLORS.success} />
            <Text style={styles.pickerText}>
              {selectedPlant ? `${selectedPlant.name} ${selectedPlant.potId ? `(${selectedPlant.potId})` : ''}` : 'All Plants'}
            </Text>
          </View>
          <Icon name="chevron-down" size={20} color={COLORS.gray500} />
        </TouchableOpacity>

        {showPlantDropdown && (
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
            <View style={styles.dropdownHeader}>
              <TouchableOpacity
                onPress={() => setShowPlantDropdown(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color={COLORS.gray500} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dropdownList}>
              {/* All Plants Option */}
              <TouchableOpacity
                style={[
                  styles.dropdownItem,
                  !selectedPlant && styles.selectedDropdownItem
                ]}
                onPress={() => {
                  setSelectedPlant(null);
                  setShowPlantDropdown(false);
                }}
              >
                <View style={styles.dropdownItemContent}>
                  <Icon 
                    name="layers" 
                    size={20} 
                    color={!selectedPlant ? COLORS.success : COLORS.gray500} 
                  />
                  <Text style={[
                    styles.dropdownItemText,
                    !selectedPlant && styles.selectedDropdownItemText
                  ]}>
                    All Plants
                  </Text>
                </View>
                {!selectedPlant && (
                  <Icon name="check" size={20} color={COLORS.success} />
                )}
              </TouchableOpacity>

              {/* Individual Plants */}
              {plants.map((plant) => (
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
          </Animated.View>
        )}
      </View>
    </View>
  );

  const renderFilterModal = () => (
    <Modal
      visible={showFilters}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowFilters(false)}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity 
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowFilters(false)}
        />
        <Animated.View 
          style={[
            styles.modalContainer,
            {
              transform: [{ translateY: modalTranslateY }]
            }
          ]}
        >
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderContent}>
              <Icon name="filter-variant" size={24} color={COLORS.success} />
              <Text style={styles.modalTitle}>Filter History</Text>
            </View>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowFilters(false)}
            >
              <Icon name="close" size={24} color={COLORS.gray500} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Time Range</Text>
              <View style={styles.dateRangeContainer}>
                <View style={styles.dateInputContainer}>
                  <Text style={styles.dateLabel}>From</Text>
                  <View style={styles.dateInputRow}>
                    <TouchableOpacity
                      style={styles.dateInput}
                      onPress={() => {
                        if (Platform.OS === 'android') {
                          setShowStartDatePicker(true);
                        } else {
                          // On iOS, show combined date and time picker
                          setShowStartDatePicker(true);
                        }
                      }}
                    >
                      <Icon name="calendar" size={20} color={COLORS.success} />
                      <Text style={styles.dateInputText}>
                        {moment(filters.startDate).format('MMM D, YYYY h:mm A')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.clearDateButton}
                      onPress={() => {
                        const defaultDate = new Date();
                        defaultDate.setDate(defaultDate.getDate() - 7);
                        setFilters(prev => ({
                          ...prev,
                          startDate: defaultDate
                        }));
                      }}
                    >
                      <Icon name="close" size={16} color={COLORS.gray500} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.dateInputContainer}>
                  <Text style={styles.dateLabel}>To</Text>
                  <View style={styles.dateInputRow}>
                    <TouchableOpacity
                      style={styles.dateInput}
                      onPress={() => {
                        if (Platform.OS === 'android') {
                          setShowEndDatePicker(true);
                        } else {
                          // On iOS, show combined date and time picker
                          setShowEndDatePicker(true);
                        }
                      }}
                    >
                      <Icon name="calendar" size={20} color={COLORS.success} />
                      <Text style={styles.dateInputText}>
                        {moment(filters.endDate).format('MMM D, YYYY h:mm A')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.clearDateButton}
                      onPress={() => {
                        setFilters(prev => ({
                          ...prev,
                          endDate: new Date()
                        }));
                      }}
                    >
                      <Icon name="close" size={16} color={COLORS.gray500} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>

            {/* Date Pickers */}
            {showStartDatePicker && (
              <DateTimePicker
                value={new Date(filters.startDate)}
                mode={Platform.OS === 'ios' ? 'datetime' : 'date'}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, date) => handleDateChange(event, date, true)}
              />
            )}
            {showStartTimePicker && Platform.OS !== 'ios' && (
              <DateTimePicker
                value={new Date(filters.startDate)}
                mode="time"
                display="default"
                onChange={(event, time) => handleTimeChange(event, time, true)}
              />
            )}
            {showEndDatePicker && (
              <DateTimePicker
                value={new Date(filters.endDate)}
                mode={Platform.OS === 'ios' ? 'datetime' : 'date'}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, date) => handleDateChange(event, date, false)}
              />
            )}
            {showEndTimePicker && Platform.OS !== 'ios' && (
              <DateTimePicker
                value={new Date(filters.endDate)}
                mode="time"
                display="default"
                onChange={(event, time) => handleTimeChange(event, time, false)}
              />
            )}

            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Watering Method</Text>
              <View style={styles.filterOptions}>
                {[null, 'manual', 'automatic', 'interval', 'scheduled'].map((method) => (
                  <TouchableOpacity
                    key={method || 'all'}
                    style={[
                      styles.filterOption,
                      filters.method === method && styles.filterOptionSelected
                    ]}
                    onPress={() => {
                      setFilters(prev => ({
                        ...prev,
                        method
                      }));
                      setPage(1);
                    }}
                  >
                    <Icon 
                      name={method ? getMethodIcon(method) : 'filter-variant'} 
                      size={20} 
                      color={filters.method === method ? COLORS.white : COLORS.success} 
                    />
                    <Text style={[
                      styles.filterOptionText,
                      filters.method === method && styles.filterOptionTextSelected
                    ]}>
                      {getMethodText(method)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Sort By</Text>
              <View style={styles.filterOptions}>
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    filters.sortBy === 'date' && styles.filterOptionSelected
                  ]}
                  onPress={() => {
                    setFilters(prev => ({
                      ...prev,
                      sortBy: 'date'
                    }));
                    setPage(1);
                  }}
                >
                  <Icon 
                    name="calendar-clock" 
                    size={20} 
                    color={filters.sortBy === 'date' ? COLORS.white : COLORS.success} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    filters.sortBy === 'date' && styles.filterOptionTextSelected
                  ]}>
                    Date
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    filters.sortBy === 'method' && styles.filterOptionSelected
                  ]}
                  onPress={() => {
                    setFilters(prev => ({
                      ...prev,
                      sortBy: 'method'
                    }));
                    setPage(1);
                  }}
                >
                  <Icon 
                    name="water" 
                    size={20} 
                    color={filters.sortBy === 'method' ? COLORS.white : COLORS.success} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    filters.sortBy === 'method' && styles.filterOptionTextSelected
                  ]}>
                    Method
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>Sort Order</Text>
              <View style={styles.filterOptions}>
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    filters.sortOrder === 'asc' && styles.filterOptionSelected
                  ]}
                  onPress={() => {
                    setFilters(prev => ({
                      ...prev,
                      sortOrder: 'asc'
                    }));
                    setPage(1);
                  }}
                >
                  <Icon 
                    name="sort-ascending" 
                    size={20} 
                    color={filters.sortOrder === 'asc' ? COLORS.white : COLORS.success} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    filters.sortOrder === 'asc' && styles.filterOptionTextSelected
                  ]}>
                    Ascending
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.filterOption,
                    filters.sortOrder === 'desc' && styles.filterOptionSelected
                  ]}
                  onPress={() => {
                    setFilters(prev => ({
                      ...prev,
                      sortOrder: 'desc'
                    }));
                    setPage(1);
                  }}
                >
                  <Icon 
                    name="sort-descending" 
                    size={20} 
                    color={filters.sortOrder === 'desc' ? COLORS.white : COLORS.success} 
                  />
                  <Text style={[
                    styles.filterOptionText,
                    filters.sortOrder === 'desc' && styles.filterOptionTextSelected
                  ]}>
                    Descending
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => {
                setFilters({
                  startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                  endDate: new Date(),
                  method: null,
                  limit: ITEMS_PER_PAGE,
                  sortBy: 'date',
                  sortOrder: 'desc',
                });
                setPage(1);
              }}
            >
              <Icon name="refresh" size={20} color={COLORS.gray600} />
              <Text style={styles.clearButtonText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => {
                setShowFilters(false);
                setPage(1);
              }}
            >
              <Icon name="check" size={20} color={COLORS.white} />
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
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
                <Text style={styles.headerTitle}>History</Text>
                <Text style={styles.headerSubtitle}>
                  Add plants to view their watering history
                </Text>
              </View>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setShowFilters(true)}
              >
                <Icon name="filter-variant" size={20} color={COLORS.white} />
                <Text style={styles.filterButtonText}>Filter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Icon name="sprout-outline" size={64} color={COLORS.gray400} />
          </View>
          <View style={styles.emptyTextContainer}>
            <Text style={styles.emptyTitle}>No Plants Found</Text>
            <Text style={styles.emptyText}>
              Add plants to view their watering history
            </Text>
          </View>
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
              <Text style={styles.headerTitle}>History</Text>
              <Text style={styles.headerSubtitle}>
                View your watering history
              </Text>
            </View>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowFilters(true)}
            >
              <Icon name="filter-variant" size={20} color={COLORS.white} />
              <Text style={styles.filterButtonText}>Filter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
      <View style={styles.separator} />
      {renderPlantSelector()}
      {renderBulkDeleteHeader()}
      <Animated.FlatList
        data={history}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        renderItem={renderHistoryItem}
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={renderFooter}
        contentContainerStyle={styles.historyList}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        removeClippedSubviews={false}
        maxToRenderPerBatch={20}
        windowSize={21}
        initialNumToRender={20}
        updateCellsBatchingPeriod={50}
        maintainVisibleContentPosition={{
          minIndexForVisible: 0,
          autoscrollToTopThreshold: 10
        }}
        extraData={[selectedItems, history.length]}
        onMomentumScrollEnd={() => {
          // Force a re-render of visible items
          setHistory(prevHistory => [...prevHistory]);
        }}
      />
      {renderFilterModal()}
      {renderDeleteConfirmationModal()}
      {renderFloatingDeleteButton()}

      {/* Date Pickers - Moved outside the modal */}
      {showStartDatePicker && (
        <DateTimePicker
          value={new Date(filters.startDate)}
          mode={Platform.OS === 'ios' ? 'datetime' : 'date'}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, date) => handleDateChange(event, date, true)}
        />
      )}
      {showStartTimePicker && (
        <DateTimePicker
          value={new Date(filters.startDate)}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, time) => handleTimeChange(event, time, true)}
        />
      )}
      {showEndDatePicker && (
        <DateTimePicker
          value={new Date(filters.endDate)}
          mode={Platform.OS === 'ios' ? 'datetime' : 'date'}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, date) => handleDateChange(event, date, false)}
        />
      )}
      {showEndTimePicker && (
        <DateTimePicker
          value={new Date(filters.endDate)}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, time) => handleTimeChange(event, time, false)}
        />
      )}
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
  headerRight: {
    marginLeft: SIZES.marginMedium,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
    padding: SIZES.paddingSmall,
    borderRadius: SIZES.radiusSmall,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  filterButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
  },
  plantSelector: {
    backgroundColor: COLORS.white,
    paddingVertical: SIZES.paddingMedium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
    zIndex: 1000,
  },
  plantSelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingLarge,
    marginBottom: SIZES.marginSmall,
  },
  sectionTitle: {
    ...FONTS.h4,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  plantCountBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: SIZES.paddingSmall,
    paddingVertical: 4,
    borderRadius: SIZES.radiusSmall,
  },
  plantCountText: {
    ...FONTS.caption,
    color: COLORS.white,
    fontWeight: '600',
  },
  pickerWrapper: {
    position: 'relative',
    marginHorizontal: SIZES.marginMedium,
    zIndex: 1001,
  },
  plantSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    paddingHorizontal: SIZES.paddingLarge,
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    ...SHADOWS.small,
  },
  plantSelectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
    flex: 1,
  },
  pickerText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    flex: 1,
  },
  historyList: {
    padding: SIZES.paddingMedium,
  },
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    marginHorizontal: SIZES.marginMedium,
    marginVertical: SIZES.marginSmall,
    ...SHADOWS.small,
    overflow: 'hidden',
  },
  selectedHistoryCard: {
    backgroundColor: 'rgba(76, 175, 80, 0.05)',
    borderColor: COLORS.primary,
    borderWidth: 1,
  },
  historyCardContent: {
    padding: SIZES.paddingMedium,
  },
  historyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  historyCardTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SIZES.marginSmall,
  },
  methodIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
  },
  historyCardTitle: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  historyCardSubtitle: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  historyCardSelection: {
    marginLeft: SIZES.marginSmall,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.paddingSmall,
    borderRadius: SIZES.radiusSmall,
    marginBottom: SIZES.marginSmall,
    gap: SIZES.marginSmall,
  },
  statusText: {
    ...FONTS.body4,
    fontWeight: '500',
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SIZES.paddingSmall,
    borderTopWidth: 1,
    borderTopColor: `${COLORS.gray}15`,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
  },
  detailText: {
    ...FONTS.body4,
    color: COLORS.textSecondary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.paddingLarge,
  },
  emptyStateTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    marginTop: SIZES.marginLarge,
    marginBottom: SIZES.marginSmall,
  },
  emptyStateText: {
    ...FONTS.body2,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...FONTS.body2,
    color: COLORS.textSecondary,
    marginTop: SIZES.marginMedium,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: COLORS.white,
  },
  emptyIconContainer: {
    marginBottom: SIZES.padding,
  },
  emptyTextContainer: {
    alignItems: 'center',
  },
  emptyTitle: {
    ...FONTS.h3,
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    ...FONTS.body3,
    color: COLORS.gray500,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: SIZES.radiusLarge,
    borderTopRightRadius: SIZES.radiusLarge,
    maxHeight: '90%',
    width: '100%',
    position: 'absolute',
    bottom: 0,
    zIndex: 1001,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.paddingLarge,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
  },
  modalTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  modalCloseButton: {
    padding: SIZES.paddingSmall,
    borderRadius: SIZES.radiusMedium,
  },
  modalContent: {
    padding: SIZES.paddingLarge,
  },
  filterSection: {
    marginBottom: SIZES.marginLarge,
  },
  filterSectionTitle: {
    ...FONTS.h4,
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
    fontWeight: '600',
  },
  dateRangeContainer: {
    gap: SIZES.marginMedium,
  },
  dateInputContainer: {
    gap: SIZES.marginSmall,
  },
  dateLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
    backgroundColor: COLORS.gray100,
    padding: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    flex: 1,
  },
  dateInputText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    flex: 1,
  },
  clearDateButton: {
    padding: 4,
    marginLeft: 8,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SIZES.marginSmall,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
    paddingHorizontal: SIZES.paddingMedium,
    paddingVertical: SIZES.paddingSmall,
    borderRadius: SIZES.radiusMedium,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    backgroundColor: COLORS.white,
    marginBottom: SIZES.marginMedium,
  },
  filterOptionSelected: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  filterOptionText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    
  },
  filterOptionTextSelected: {
    color: COLORS.white,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SIZES.marginMedium,
    padding: SIZES.paddingLarge,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray, 
  },
  clearButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.marginSmall,
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    backgroundColor: COLORS.gray200,
  },
  clearButtonText: {
    ...FONTS.body2,
    color: COLORS.gray600,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.marginSmall,
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    backgroundColor: COLORS.success,
  },
  applyButtonText: {
    ...FONTS.body2,
    color: COLORS.white,
    fontWeight: '600',
  },
  deleteAction: {
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    marginTop: 10,
    height: '90%',
    borderTopRightRadius: SIZES.radiusMedium,
    borderBottomRightRadius: SIZES.radiusMedium,
  },
  loadingMore: {
    paddingVertical: SIZES.paddingMedium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    marginTop: SIZES.marginSmall,
    maxHeight: 300,
    zIndex: 9999,
    elevation: 5,
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.paddingSmall,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  dropdownTitle: {
    ...FONTS.h4,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  closeButton: {
    padding: SIZES.paddingSmall,
  },
  dropdownList: {
    maxHeight: 250,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.paddingLarge,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  selectedDropdownItem: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dropdownItemText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginSmall,
  },
  selectedDropdownItemText: {
    color: COLORS.success,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: SIZES.marginSmall,
  },
  bulkDeleteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingLarge,
    paddingVertical: SIZES.paddingMedium,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  selectAllContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.marginSmall,
  },
  selectAllText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginSmall,
  },
  floatingDeleteButton: {
    position: 'absolute',
    bottom: SIZES.paddingLarge,
    left: SIZES.paddingLarge,
    right: SIZES.paddingLarge,
    zIndex: 1000,
  },
  floatingDeleteButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SIZES.marginSmall,
    backgroundColor: 'rgba(238, 81, 73, 0.73)',
    borderWidth: 1,
    borderColor: 'rgba(212, 62, 54, 0.62)',
    paddingVertical: SIZES.paddingMedium,
    borderRadius: SIZES.radiusMedium,
    ...SHADOWS.medium,
  },
  floatingDeleteButtonText: {
    ...FONTS.body2,
    color: '#FFFFF0',
    fontWeight: '600',
  },
});

export default HistoryScreen;