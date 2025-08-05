import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  TextInput,
  Alert,
  Animated,
  Dimensions,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

const UserManagement = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    loadUsers();
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const loadUsers = async () => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock data
      const mockUsers = [
        {
          id: '1',
          name: 'John Doe',
          email: 'john@example.com',
          role: 'user',
          status: 'active',
          lastActive: '2 hours ago',
          avatar: null,
        },
        {
          id: '2',
          name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'admin',
          status: 'active',
          lastActive: '1 hour ago',
          avatar: null,
        },
        {
          id: '3',
          name: 'Mike Johnson',
          email: 'mike@example.com',
          role: 'user',
          status: 'inactive',
          lastActive: '3 days ago',
          avatar: null,
        },
        {
          id: '4',
          name: 'Sarah Wilson',
          email: 'sarah@example.com',
          role: 'user',
          status: 'active',
          lastActive: '30 minutes ago',
          avatar: null,
        },
      ];
      
      setUsers(mockUsers);
      setFilteredUsers(mockUsers);
    } catch (error) {
      Alert.alert('Error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    filterUsers(query, selectedFilter);
  };

  const handleFilter = (filter) => {
    setSelectedFilter(filter);
    filterUsers(searchQuery, filter);
  };

  const filterUsers = (query, filter) => {
    let filtered = users;
    
    // Apply search filter
    if (query) {
      filtered = filtered.filter(user =>
        user.name.toLowerCase().includes(query.toLowerCase()) ||
        user.email.toLowerCase().includes(query.toLowerCase())
      );
    }
    
    // Apply status filter
    if (filter !== 'all') {
      filtered = filtered.filter(user => user.status === filter);
    }
    
    setFilteredUsers(filtered);
  };

  const handleUserAction = (userId, action) => {
    Alert.alert(
      'Confirm Action',
      `Are you sure you want to ${action} this user?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: action === 'delete' ? 'destructive' : 'default',
          onPress: () => {
            // Handle user action
            Alert.alert('Success', `User ${action}d successfully`);
          },
        },
      ]
    );
  };

  const renderUserCard = (user, index) => (
    <Animated.View
      key={user.id}
      style={[
        styles.userCard,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim },
          ],
        },
      ]}
    >
      <View style={styles.userInfo}>
        <View style={styles.avatarContainer}>
          {user.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.defaultAvatar]}>
              <Icon name="account" size={24} color={COLORS.white} />
            </View>
          )}
          <View style={[styles.statusDot, { backgroundColor: user.status === 'active' ? COLORS.success : COLORS.gray }]} />
        </View>
        
        <View style={styles.userDetails}>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <View style={styles.userMeta}>
            <View style={[styles.roleBadge, { backgroundColor: user.role === 'admin' ? COLORS.adminPrimary + '20' : COLORS.lightGray }]}>
              <Text style={[styles.roleText, { color: user.role === 'admin' ? COLORS.adminPrimary : COLORS.gray }]}>
                {user.role}
              </Text>
            </View>
            <Text style={styles.lastActive}>{user.lastActive}</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.userActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleUserAction(user.id, 'edit')}
          activeOpacity={0.7}
        >
          <Icon name="pencil" size={16} color={COLORS.adminPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleUserAction(user.id, 'delete')}
          activeOpacity={0.7}
        >
          <Icon name="delete" size={16} color={COLORS.error} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderFilterButton = (filter, label, icon) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === filter && styles.filterButtonActive,
      ]}
      onPress={() => handleFilter(filter)}
      activeOpacity={0.7}
    >
      <Icon name={icon} size={16} color={selectedFilter === filter ? COLORS.white : COLORS.adminPrimary} />
      <Text style={[styles.filterText, selectedFilter === filter && styles.filterTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Enhanced Header with Gradient */}
        <LinearGradient
          colors={[COLORS.adminPrimary, '#6BBF76']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <Animated.View
            style={[
              styles.headerContent,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>User Management</Text>
              <Text style={styles.headerSubtitle}>Manage system users</Text>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => Alert.alert('Add User', 'Add user functionality')}
              activeOpacity={0.7}
            >
              <Icon name="account-plus" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </Animated.View>
        </LinearGradient>

        {/* Search and Filters */}
        <Animated.View
          style={[
            styles.searchSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.searchContainer}>
            <Icon name="magnify" size={20} color={COLORS.gray} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              value={searchQuery}
              onChangeText={handleSearch}
              placeholderTextColor={COLORS.gray}
            />
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
            {renderFilterButton('all', 'All', 'account-group')}
            {renderFilterButton('active', 'Active', 'account-check')}
            {renderFilterButton('inactive', 'Inactive', 'account-off')}
            {renderFilterButton('admin', 'Admins', 'shield-account')}
          </ScrollView>
        </Animated.View>

        {/* Stats Overview */}
        <Animated.View
          style={[
            styles.statsContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{users.length}</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {users.filter(u => u.status === 'active').length}
            </Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {users.filter(u => u.role === 'admin').length}
            </Text>
            <Text style={styles.statLabel}>Admins</Text>
          </View>
        </Animated.View>

        {/* Users List */}
        <View style={styles.usersContainer}>
          <Text style={styles.sectionTitle}>Users ({filteredUsers.length})</Text>
          {filteredUsers.map(renderUserCard)}
          
          {filteredUsers.length === 0 && (
            <Animated.View
              style={[
                styles.emptyState,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <Icon name="account-group-outline" size={48} color={COLORS.lightGray} />
              <Text style={styles.emptyStateText}>No users found</Text>
              <Text style={styles.emptyStateSubtext}>
                {searchQuery ? 'Try adjusting your search' : 'No users match your criteria'}
              </Text>
            </Animated.View>
          )}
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
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    ...FONTS.h2,
    color: COLORS.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    ...FONTS.body3,
    color: COLORS.white,
    opacity: 0.9,
  },
  addButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  searchSection: {
    padding: SIZES.padding,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightBackground,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.base * 2,
    marginBottom: SIZES.base * 2,
  },
  searchIcon: {
    marginRight: SIZES.base,
  },
  searchInput: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.black,
    paddingVertical: SIZES.base * 2,
  },
  filterContainer: {
    marginBottom: SIZES.base,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SIZES.base * 2,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius,
    marginRight: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  filterButtonActive: {
    backgroundColor: COLORS.adminPrimary,
  },
  filterText: {
    ...FONTS.body4,
    color: COLORS.adminPrimary,
    marginLeft: SIZES.base,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    marginBottom: SIZES.base * 2,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    marginHorizontal: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statNumber: {
    ...FONTS.h2,
    color: COLORS.adminPrimary,
    marginBottom: 4,
  },
  statLabel: {
    ...FONTS.body4,
    color: COLORS.gray,
  },
  usersContainer: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h4,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  userCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SIZES.base * 2,
    marginBottom: SIZES.base,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: SIZES.base * 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  defaultAvatar: {
    backgroundColor: COLORS.adminPrimary,
  },
  statusDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.gray,
    marginBottom: SIZES.base,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleBadge: {
    paddingHorizontal: SIZES.base,
    paddingVertical: 2,
    borderRadius: 12,
    marginRight: SIZES.base,
  },
  roleText: {
    ...FONTS.body4,
    textTransform: 'capitalize',
  },
  lastActive: {
    ...FONTS.body4,
    color: COLORS.gray,
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: SIZES.base,
    marginLeft: SIZES.base,
  },
  deleteButton: {
    backgroundColor: COLORS.error + '10',
    borderRadius: SIZES.radius,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SIZES.base * 4,
  },
  emptyStateText: {
    ...FONTS.h4,
    color: COLORS.gray,
    marginTop: SIZES.base * 2,
  },
  emptyStateSubtext: {
    ...FONTS.body3,
    color: COLORS.lightGray,
    textAlign: 'center',
    marginTop: SIZES.base,
  },
});

export default UserManagement; 