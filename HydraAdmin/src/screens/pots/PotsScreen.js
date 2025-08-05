import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  StatusBar,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import { getDatabase, ref, onValue } from 'firebase/database';
import { auth } from '../../config/firebase';
import LinearGradient from 'react-native-linear-gradient';
import { formatDistanceToNow } from 'date-fns';

const { width } = Dimensions.get('window');

const PotCard = ({ pot, onDelete }) => {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleDelete = async () => {
    try {
      await onDelete(pot.id);
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting pot:', error);
      Alert.alert('Error', 'Failed to delete pot. Please try again.');
    }
  };

  return (
    <View style={styles.potCard}>
      <View style={styles.potHeader}>
        <TouchableOpacity 
          style={styles.potInfo}
          onPress={() => setIsExpanded(!isExpanded)}>
          <Icon 
            name={pot.occupied ? "flower" : "pot"} 
            size={28} 
            color={pot.occupied ? COLORS.success : COLORS.gray} 
          />
          <View style={styles.potDetails}>
            <Text style={styles.potName}>{pot.name || pot.id}</Text>
            <View style={styles.potMeta}>
              <View style={[styles.statusBadge, { backgroundColor: pot.occupied ? COLORS.success : '#9E9E9E' }]}>
                <Text style={[styles.statusText, { color: COLORS.white }]}>
                  {pot.occupied ? 'Occupied' : 'Vacant'}
                </Text>
              </View>
              {pot.lastWateringTime && (
                <View style={styles.lastWateredContainer}>
                  <Icon name="water" size={14} color={COLORS.gray} style={styles.metaIcon} />
                  <Text style={styles.lastWateredText}>
                    Last watered: {formatDistanceToNow(new Date(pot.lastWateringTime), { addSuffix: true })}
                  </Text>
                </View>
              )}
            </View>
          </View>
          <Icon 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={24} 
            color={COLORS.gray} 
            style={styles.expandIcon}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.deleteButton, { backgroundColor: COLORS.lightError }]}
          onPress={() => setShowDeleteModal(true)}>
          <Icon name="delete" size={20} color={COLORS.error} />
        </TouchableOpacity>
      </View>

      {isExpanded && (
        <View style={styles.expandedContent}>
          <View style={styles.detailsGrid}>
            <View style={styles.sectionHeader}>
              <Icon name="thermometer" size={20} color={COLORS.adminPrimary} style={styles.sectionIcon} />
              <Text style={styles.sectionTitle}>Sensor Information</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Temperature</Text>
              <Text style={styles.detailValue}>{pot.temperature || '0'}°C</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Soil Moisture</Text>
              <Text style={styles.detailValue}>{pot.soilMoisture || '0'}%</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Humidity</Text>
              <Text style={styles.detailValue}>{pot.humidity || '0'}%</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Plant ID</Text>
              <Text style={styles.detailValue}>{pot.plantId || 'None'}</Text>
            </View>
          </View>
        </View>
      )}

      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Icon name="alert-circle" size={48} color={COLORS.error} style={styles.modalIcon} />
            <Text style={styles.modalTitle}>Delete Pot</Text>
            <Text style={styles.modalText}>
              Are you sure you want to delete this pot? This action cannot be undone.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDeleteModal(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleDelete}>
                <Text style={styles.confirmButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const PotsScreen = () => {
  const [pots, setPots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [authUser, setAuthUser] = useState(null);

  // Check authentication status
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setAuthUser(user);
      if (!user) {
        setLoading(false);
        setPots([]);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const db = getDatabase();
    const potsRef = ref(db);
    const unsubscribe = onValue(potsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const potKeys = Object.keys(data).filter(key => key.startsWith('pot'));
      const potsArray = potKeys.map(id => ({
        id,
        ...data[id],
      }));
      setPots(potsArray);
      setLoading(false);
    }, (error) => {
      console.error('Database error:', error);
      setPots([]);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [authUser]);

  const handleDeletePot = async (potId) => {
    try {
      const db = getDatabase();
      const potRef = ref(db, potId);
      await potRef.remove();
      Alert.alert('Success', 'Pot deleted successfully!');
    } catch (error) {
      console.error('Error deleting pot:', error);
      Alert.alert('Error', 'Failed to delete pot. Please try again.');
    }
  };

  const filteredAndSortedPots = useMemo(() => {
    let filtered = pots;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = pots.filter(pot => {
        const potNumber = pot.id.replace('pot', '');
        return potNumber.includes(query) || pot.id.toLowerCase().includes(query);
      });
    }
    const sorted = [...filtered].sort((a, b) => {
      const numA = parseInt(a.id.replace('pot', '')) || 0;
      const numB = parseInt(b.id.replace('pot', '')) || 0;
      return sortOrder === 'asc' ? numA - numB : numB - numA;
    });
    return sorted;
  }, [pots, searchQuery, sortOrder]);

  if (!authUser && !loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Icon name="account-alert" size={64} color={COLORS.error} />
          <Text style={styles.errorText}>Authentication required</Text>
          <Text style={styles.errorSubtext}>Please log in to access this feature</Text>
        </View>
      </SafeAreaView>
    );
  }
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      <LinearGradient
        colors={[COLORS.adminPrimary, '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Manage Pots</Text>
            <Text style={styles.headerSubtitle}>Monitor and manage smart pots</Text>
          </View>
        </View>
        <View style={styles.quickStats}>
          <View style={styles.statItem}>
            <Icon name="pot" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>{pots.length}</Text>
            <Text style={styles.statLabel}>Total Pots</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="check-circle" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>
              {pots.filter(pot => pot.occupied).length}
            </Text>
            <Text style={styles.statLabel}>Occupied</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="circle-outline" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>
              {pots.filter(pot => !pot.occupied).length}
            </Text>
            <Text style={styles.statLabel}>Vacant</Text>
          </View>
        </View>
      </LinearGradient>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading pots...</Text>
        </View>
      ) : filteredAndSortedPots.length === 0 ? (
        <View style={styles.loadingContainer}>
          <Icon name="flower-outline" size={64} color={COLORS.gray} />
          <Text style={styles.errorText}>No pots found</Text>
          <Text style={styles.errorSubtext}>
            No pots are currently available in the system
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredAndSortedPots}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PotCard pot={item} onDelete={handleDeletePot} />
          )}
          contentContainerStyle={styles.potList}
          showsVerticalScrollIndicator={false}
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
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight / 2 : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding,
    marginTop: 0,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    ...FONTS.h1,
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    ...FONTS.body2,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
    fontSize: 15,
    letterSpacing: 0.2,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingVertical: SIZES.paddingSmall,
    paddingHorizontal: SIZES.paddingSmall,
    margin: SIZES.padding,
    marginTop: 0,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: SIZES.paddingSmall,
  },
  statValue: {
    ...FONTS.h2,
    color: COLORS.white,
    marginBottom: 2,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  statLabel: {
    ...FONTS.body4,
    color: COLORS.white,
    fontWeight: '500',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding * 2,
  },
  loadingText: {
    ...FONTS.body2,
    color: COLORS.textSecondary,
    marginTop: SIZES.padding,
  },
  errorText: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginTop: SIZES.padding,
  },
  errorSubtext: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SIZES.base,
  },
  potList: {
    padding: SIZES.padding,
  },
  potCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: SIZES.padding,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  potHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding * 1.2,
  },
  potInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
  },
  potDetails: {
    marginLeft: SIZES.padding,
    flex: 1,
  },
  potName: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  potMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SIZES.base,
  },
  statusBadge: {
    paddingHorizontal: SIZES.base,
    paddingVertical: 4,
    borderRadius: SIZES.radius,
  },
  statusText: {
    ...FONTS.body4,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  lastWateredContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    marginRight: 4,
  },
  lastWateredText: {
    ...FONTS.body4,
    color: COLORS.gray,
    fontSize: 12,
    letterSpacing: 0.1,
  },
  deleteButton: {
    padding: SIZES.base,
    borderRadius: SIZES.radius,
    marginLeft: SIZES.base,
  },
  expandedContent: {
    padding: SIZES.padding * 1.2,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailsGrid: {
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.base,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
    paddingBottom: SIZES.base,
  },
  sectionIcon: {
    marginRight: SIZES.base,
  },
  sectionTitle: {
    ...FONTS.h4,
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SIZES.base,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  detailLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  detailValue: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    width: '80%',
    alignItems: 'center',
  },
  modalIcon: {
    marginBottom: SIZES.base,
  },
  modalTitle: {
    ...FONTS.h2,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  modalText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SIZES.padding,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SIZES.base,
  },
  cancelButton: {
    backgroundColor: COLORS.lightGray,
  },
  confirmButton: {
    backgroundColor: COLORS.adminPrimary,
  },
  cancelButtonText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
  },
  confirmButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
  },
  expandIcon: {
    marginLeft: 'auto',
    padding: SIZES.base,
  },
});

export default PotsScreen;