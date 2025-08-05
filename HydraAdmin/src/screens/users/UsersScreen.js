import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  StatusBar,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { subscribeToUsers, deleteUser } from '../../api/services/userService';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import { doc, setDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, getAuth, updateProfile } from 'firebase/auth';
import firebase from 'firebase/compat/app';
import { firestore, auth } from '../../config/firebase';
import LinearGradient from 'react-native-linear-gradient';
import { useAuth } from '../../context/AdminAuthContext';
import { app as modularApp } from '../../config/firebase';

if (!firebase.apps.length) {
  firebase.initializeApp(modularApp.options);
}

const { width } = Dimensions.get('window');

const UserCard = ({ user, onDelete }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [userPlants, setUserPlants] = useState([]);
  const [loadingPlants, setLoadingPlants] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (isExpanded && user.id) {
      loadUserPlants();
    }
  }, [isExpanded, user.id]);

  const loadUserPlants = async () => {
    try {
      setLoadingPlants(true);
      const plantsRef = collection(firestore, 'users', user.id, 'plants');
      const snapshot = await getDocs(plantsRef);
      const plants = [];
      snapshot.docs.forEach(doc => {
        plants.push({ id: doc.id, ...doc.data() });
      });
      setUserPlants(plants);
    } catch (error) {
      console.error('Error loading user plants:', error);
    } finally {
      setLoadingPlants(false);
    }
  };

  const getRoleColor = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return '#2196F3'; // Material Blue
      case 'super_admin':
        return '#FF9500';
      default:
        return '#34C759';
    }
  };

  const getRoleIcon = (role) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'shield-account';
      case 'super_admin':
        return 'shield-star';
      default:
        return 'account';
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Not available';
    
    try {
      if (timestamp.toDate) {
        return timestamp.toDate().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      
      if (typeof timestamp === 'string') {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      
      return 'Invalid date format';
    } catch (error) {
      console.log('Date formatting error:', error);
      return 'Invalid date';
    }
  };

  const handleDelete = async () => {
    try {
      await onDelete(user.id);
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting user:', error);
      Alert.alert('Error', 'Failed to delete user. Please try again.');
    }
  };

  // Helper function to get the appropriate profile image source
  const getProfileImageSource = () => {
    // Check for imageBase64 first (used by admins)
    if (user.imageBase64) {
      return { uri: `data:image/jpeg;base64,${user.imageBase64}` };
    }
    // Check for photoURL (used by regular users or Firebase Auth)
    if (user.photoURL) {
      return { uri: user.photoURL };
    }
    // No image available
    return null;
  };

  const profileImageSource = getProfileImageSource();

  return (
    <View style={styles.userCard}>
      <View style={styles.userInfo}>
        {profileImageSource ? (
          <Image
            source={profileImageSource}
            style={styles.userAvatar}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Icon name="account-circle" size={40} color={COLORS.adminPrimary} />
          </View>
        )}
        <View style={styles.userDetails}>
          <Text style={styles.userName} numberOfLines={1} ellipsizeMode="tail">
            {user.displayName || user.name || 'No Name'}
          </Text>
          <Text style={styles.userEmail} numberOfLines={1} ellipsizeMode="tail">
            {user.email || 'No Email'}
          </Text>
          <View style={styles.roleContainer}>
            <Icon
              name={getRoleIcon(user.role)}
              size={16}
              color={getRoleColor(user.role)}
              style={styles.roleIcon}
            />
            <Text style={[styles.userRole, { color: getRoleColor(user.role) }]}>
              {user.role || 'User'}
            </Text>
          </View>
        </View>
      </View>

      {isExpanded && (
        <View style={styles.expandedDetails}>
          <View style={styles.detailRow}>
            <Icon name="calendar" size={16} color={COLORS.gray} style={styles.detailIcon} />
            <Text style={styles.detailText}>
              Joined: {formatDate(user.createdAt)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Icon name="clock-outline" size={16} color={COLORS.gray} style={styles.detailIcon} />
            <Text style={styles.detailText}>
              Last login: {formatDate(user.lastLogin)}
            </Text>
          </View>
          {user.linkedEmails && user.linkedEmails.length > 0 && (
            <View style={styles.detailRow}>
              <Icon name="email-multiple" size={16} color={COLORS.gray} style={styles.detailIcon} />
              <Text style={styles.detailText}>
                Linked emails: {user.linkedEmails.join(', ')}
              </Text>
            </View>
          )}

          <View style={styles.potsSection}>
            <View style={styles.sectionHeader}>
              <Icon name="flower" size={20} color={COLORS.adminPrimary} style={styles.sectionIcon} />
              <Text style={styles.sectionTitle}>Registered Plants & Pots</Text>
            </View>
            
            {loadingPlants ? (
              <ActivityIndicator color={COLORS.adminPrimary} style={styles.loadingIndicator} />
            ) : userPlants.length > 0 ? (
              userPlants.map((plant) => (
                <View key={plant.id} style={styles.plantCard}>
                  <View style={styles.plantInfo}>
                    <Icon name="flower-outline" size={24} color={COLORS.adminPrimary} />
                    <View style={styles.plantDetails}>
                      <Text style={styles.plantName}>{plant.name || 'Unnamed Plant'}</Text>
                      <Text style={styles.plantType}>{plant.type || 'No type specified'}</Text>
                      <Text style={styles.potId}>Pot ID: {plant.potId || 'Not assigned'}</Text>
                      {plant.description && (
                        <Text style={styles.plantDescription}>{plant.description}</Text>
                      )}
                      {plant.conditions && (
                        <View style={styles.conditions}>
                          <Text style={styles.conditionText}>
                            Moisture: {plant.conditions.soilMoisture?.min || 0}% - {plant.conditions.soilMoisture?.max || 0}%
                          </Text>
                          <Text style={styles.conditionText}>
                            Temperature: {plant.conditions.temperature?.min || 0}°C - {plant.conditions.temperature?.max || 0}°C
                          </Text>
                          <Text style={styles.conditionText}>
                            Humidity: {plant.conditions.humidity?.min || 0}% - {plant.conditions.humidity?.max || 0}%
                          </Text>
                        </View>
                      )}
                      <Text style={styles.plantDates}>
                        Created: {formatDate(plant.createdAt)}
                      </Text>
                      <Text style={styles.plantDates}>
                        Last Updated: {formatDate(plant.updatedAt)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.noPlantsText}>No plants registered</Text>
            )}
          </View>
        </View>
      )}

      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.viewMoreButton}
          onPress={() => setIsExpanded(!isExpanded)}>
          <Icon
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={24}
            color={COLORS.adminPrimary}
          />
          <Text style={styles.viewMoreText}>
            {isExpanded ? 'Show Less' : 'View More'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.actionButton, 
            styles.deleteButton,
            user.role?.toLowerCase() === 'admin' && styles.adminDeleteButton
          ]}
          onPress={() => setShowDeleteModal(true)}>
          <Icon 
            name="delete" 
            size={24} 
            color={user.role?.toLowerCase() === 'admin' ? COLORS.white : COLORS.error} 
          />
        </TouchableOpacity>
      </View>

      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}>
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContent}>
            <Icon name="alert-circle" size={48} color={COLORS.error} style={styles.deleteModalIcon} />
            <Text style={styles.deleteModalTitle}>Delete User</Text>
            <Text style={styles.deleteModalText}>
              Are you sure you want to delete this user? This action cannot be undone.
            </Text>
            <View style={styles.deleteModalButtons}>
              <TouchableOpacity
                style={[styles.deleteModalButton, styles.deleteModalCancelButton]}
                onPress={() => setShowDeleteModal(false)}>
                <Text style={styles.deleteModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.deleteModalButton, styles.deleteModalConfirmButton]}
                onPress={handleDelete}>
                <Text style={styles.deleteModalConfirmText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const CreateUserModal = ({ visible, onClose, onUserCreated }) => {
  const { user: currentAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordError, setAdminPasswordError] = useState('');

  const validateForm = () => {
    if (!email || !password || !confirmPassword || !displayName) {
      Alert.alert('Error', 'Please fill in all required fields');
      return false;
    }
    if (isAdmin && !adminCode) {
      Alert.alert('Error', 'Please enter the admin code');
      return false;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return false;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return false;
    }
    if (!adminPassword) {
      setAdminPasswordError('Please enter your password to confirm.');
      return false;
    }
    setAdminPasswordError('');
    return true;
  };

  const handleCreateUser = async () => {
    if (!validateForm()) return;
    setLoading(true);
    let secondaryApp = null;
    try {
      // Store current admin credentials
      const adminEmail = currentAdmin?.email;
      const adminPass = adminPassword;
      if (!adminEmail || !adminPass) {
        setAdminPasswordError('Missing admin credentials.');
        setLoading(false);
        return;
      }
      // Initialize secondary app if not already
      try {
        secondaryApp = firebase.app('Secondary');
      } catch (e) {
        secondaryApp = firebase.initializeApp(firebase.app().options, 'Secondary');
      }
      const secondaryAuth = getAuth(secondaryApp);
      // Create the user (this will NOT switch session)
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      // Set displayName in Firebase Auth for the new user
      await updateProfile(userCredential.user, { displayName });
      // Create the user document in Firestore
      await setDoc(doc(firestore, 'users', userCredential.user.uid), {
        uid: userCredential.user.uid,
        email: email,
        displayName: displayName,
        role: isAdmin ? 'admin' : 'user',
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
        emailVerified: false,
      });
      // Sign out from secondary app
      await secondaryAuth.signOut();
      Alert.alert('Success', 'User created successfully', [
        {
          text: 'OK',
          onPress: () => {
            resetForm();
            onClose();
            if (onUserCreated) onUserCreated();
          },
        },
      ]);
    } catch (error) {
      if (error.code === 'auth/wrong-password') {
        setAdminPasswordError('Incorrect admin password.');
      } else {
        setAdminPasswordError('');
        console.error('Error creating user:', error);
        Alert.alert('Error', error.message || 'Failed to create user');
      }
    } finally {
      setLoading(false);
      // Optionally delete the secondary app instance to clean up
      if (secondaryApp) {
        try { secondaryApp.delete && secondaryApp.delete(); } catch (e) {}
      }
    }
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setDisplayName('');
    setAdminCode('');
    setIsAdmin(false);
    setShowPassword(false);
    setAdminPassword('');
    setAdminPasswordError('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => !loading && onClose()}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.createModalContainer}>
        <View style={styles.createModalContent}>
          <View style={styles.createModalHeader}>
            <Text style={styles.createModalTitle}>Create New User</Text>
            <TouchableOpacity
              style={styles.createModalCloseButton}
              onPress={() => !loading && onClose()}>
              <Icon name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.createModalBody}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Display Name</Text>
              <View style={styles.inputContainer}>
                <Icon name="account" size={20} color={COLORS.gray} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter display name"
                  placeholderTextColor={COLORS.gray}
                  value={displayName}
                  onChangeText={setDisplayName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <View style={styles.inputContainer}>
                <Icon name="email" size={20} color={COLORS.gray} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter email address"
                  placeholderTextColor={COLORS.gray}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.inputContainer}>
                <Icon name="lock" size={20} color={COLORS.gray} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter password"
                  placeholderTextColor={COLORS.gray}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}>
                  <Icon
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={20}
                    color={COLORS.gray}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Confirm Password</Text>
              <View style={styles.inputContainer}>
                <Icon name="lock-check" size={20} color={COLORS.gray} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm password"
                  placeholderTextColor={COLORS.gray}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.adminToggle, isAdmin && styles.adminToggleActive]}
              onPress={() => {
                setIsAdmin(!isAdmin);
                if (!isAdmin) {
                  setAdminCode(''); // Clear admin code when enabling admin mode
                }
              }}>
              <View style={styles.adminToggleContent}>
                <Icon
                  name={isAdmin ? 'shield-check' : 'shield-outline'}
                  size={24}
                  color={isAdmin ? COLORS.white : COLORS.adminPrimary}
                />
                <Text style={[styles.adminToggleText, isAdmin && styles.adminToggleTextActive]}>
                  Create as Admin User
                </Text>
              </View>
              <Icon
                name={isAdmin ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                size={24}
                color={isAdmin ? COLORS.white : COLORS.adminPrimary}
              />
            </TouchableOpacity>

            {isAdmin && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Admin Code</Text>
                <View style={styles.inputContainer}>
                  <Icon name="shield-key" size={20} color={COLORS.gray} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter admin code"
                    placeholderTextColor={COLORS.gray}
                    value={adminCode}
                    onChangeText={setAdminCode}
                    autoCapitalize="none"
                    secureTextEntry
                  />
                </View>
              </View>
            )}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Your Password (for confirmation)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                value={adminPassword}
                onChangeText={setAdminPassword}
                secureTextEntry
                editable={!loading}
              />
              {adminPasswordError ? (
                <Text style={{ color: 'red', marginTop: 4 }}>{adminPasswordError}</Text>
              ) : null}
            </View>
          </ScrollView>

          <View style={styles.createModalFooter}>
            <TouchableOpacity
              style={[styles.createModalButton, styles.createModalCancelButton]}
              onPress={() => !loading && onClose()}
              disabled={loading}>
              <Text style={styles.createModalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.createModalButton, styles.createModalSubmitButton, loading && styles.createButtonDisabled]}
              onPress={handleCreateUser}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Icon name="account-plus" size={24} color={COLORS.white} />
                  <Text style={styles.createModalSubmitText}>Create User</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const UsersScreen = () => {
  const { user: currentUser } = useAuth();
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'admins', 'users'
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToUsers((updatedUsers, err) => {
      if (err) {
        setError('Failed to load users');
        console.error(err);
      } else {
        console.log('[HYDRA-ADMIN] Users loaded:', updatedUsers.length);
        console.log('[HYDRA-ADMIN] Users details:', updatedUsers.map(user => ({
          id: user.id,
          email: user.email,
          role: user.role,
          displayName: user.displayName
        })));
        console.log('[HYDRA-ADMIN] Admin users count:', updatedUsers.filter(user => user.role?.toLowerCase() === 'admin').length);
        setUsers(updatedUsers);
        setError(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleDeleteUser = async (userId) => {
    try {
      // Prevent self-deletion
      if (currentUser?.uid === userId) {
        Alert.alert('Error', 'You cannot delete your own account');
        return;
      }
      
      // Get the user to be deleted to check if they're an admin
      const userToDelete = users.find(u => u.id === userId);
      const isAdminUser = userToDelete?.role?.toLowerCase() === 'admin';
      
      if (isAdminUser) {
        Alert.alert(
          'Delete Admin User',
          'Are you sure you want to delete this admin user? This action cannot be undone.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Delete Admin', 
              style: 'destructive',
              onPress: async () => {
                try {
                  await deleteUser(userId);
                  Alert.alert('Success', 'Admin user deleted successfully');
                } catch (err) {
                  Alert.alert('Error', 'Failed to delete admin user');
                  console.error(err);
                }
              }
            }
          ]
        );
      } else {
        // Regular user deletion
        await deleteUser(userId);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to delete user');
      console.error(err);
    }
  };

  const filteredUsers = users.filter((user) => {
    // First apply the role filter
    const matchesRole = 
      activeFilter === 'all' ? true :
      activeFilter === 'admins' ? user.role?.toLowerCase() === 'admin' :
      !user.role || user.role.toLowerCase() !== 'admin';

    // Then apply the search filter
    const matchesSearch = 
      (user.displayName?.toLowerCase() || user.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (user.email?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (user.role?.toLowerCase() || '').includes(searchQuery.toLowerCase());

    return matchesRole && matchesSearch;
  });

  console.log('[HYDRA-ADMIN] UsersScreen - All users:', users.length);
  console.log('[HYDRA-ADMIN] UsersScreen - Active filter:', activeFilter);
  console.log('[HYDRA-ADMIN] UsersScreen - Filtered users:', filteredUsers.length);
  console.log('[HYDRA-ADMIN] UsersScreen - Admin users:', users.filter(user => user.role?.toLowerCase() === 'admin').length);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.adminPrimary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton} 
          onPress={() => {
            setLoading(true);
            setError(null);
          }}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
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
            <Text style={styles.headerTitle}>Manage Users</Text>
            <Text style={styles.headerSubtitle}>Manage and monitor user accounts</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowCreateModal(true)}>
            <Icon name="plus" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.quickStats}>
          <View style={styles.statItem}>
            <Icon name="account-group" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>
              {users.length}
            </Text>
            <Text style={styles.statLabel}>All Users</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="shield-account" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>
              {users.filter(user => user.role?.toLowerCase() === 'admin').length}
            </Text>
            <Text style={styles.statLabel}>Admins</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="account" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>
              {users.filter(user => !user.role || user.role.toLowerCase() !== 'admin').length}
            </Text>
            <Text style={styles.statLabel}>Users</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'all' && styles.filterButtonActive
          ]}
          onPress={() => setActiveFilter('all')}>
          <Text style={[
            styles.filterButtonText,
            activeFilter === 'all' && styles.filterButtonTextActive
          ]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'admins' && styles.filterButtonActive
          ]}
          onPress={() => setActiveFilter('admins')}>
          <Text style={[
            styles.filterButtonText,
            activeFilter === 'admins' && styles.filterButtonTextActive
          ]}>Admins</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'users' && styles.filterButtonActive
          ]}
          onPress={() => setActiveFilter('users')}>
          <Text style={[
            styles.filterButtonText,
            activeFilter === 'users' && styles.filterButtonTextActive
          ]}>Users</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Icon name="magnify" size={20} color={COLORS.gray} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search users..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.gray}
          />
          {searchQuery ? (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}>
              <Icon name="close-circle" size={20} color={COLORS.gray} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <UserCard
            user={item}
            onDelete={handleDeleteUser}
          />
        )}
        contentContainerStyle={styles.userList}
        showsVerticalScrollIndicator={false}
      />

      <CreateUserModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onUserCreated={() => {
          // setLoading(true); // Remove this line
          setError(null);
        }}
      />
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
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
  searchContainer: {
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.base,
    height: 40,
  },
  searchIcon: {
    marginRight: SIZES.base,
  },
  searchInput: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 15,
    letterSpacing: 0.2,
  },
  clearButton: {
    padding: SIZES.base,
  },
  userList: {
    padding: SIZES.padding,
  },
  userCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.lightGray,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDetails: {
    flex: 1,
    marginLeft: SIZES.padding,
  },
  userName: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    marginBottom: 4,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  userEmail: {
    ...FONTS.body3,
    color: COLORS.gray,
    marginBottom: 4,
    fontSize: 14,
    letterSpacing: 0.1,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIcon: {
    marginRight: 4,
  },
  userRole: {
    ...FONTS.body4,
    textTransform: 'capitalize',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  expandedDetails: {
    marginTop: SIZES.padding,
    paddingTop: SIZES.padding,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.padding / 2,
  },
  detailIcon: {
    marginRight: SIZES.padding / 2,
  },
  detailText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    flex: 1,
    fontSize: 14,
    letterSpacing: 0.1,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SIZES.padding,
  },
  viewMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding / 2,
  },
  viewMoreText: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  actionButton: {
    padding: SIZES.padding / 2,
    borderRadius: SIZES.radius,
  },
  deleteButton: {
    backgroundColor: COLORS.lightError,
  },
  adminDeleteButton: {
    backgroundColor: COLORS.error,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    ...FONTS.body3,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    padding: 12,
    backgroundColor: COLORS.adminPrimary,
    borderRadius: SIZES.radius,
  },
  retryButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
  },
  potsSection: {
    marginTop: SIZES.padding,
    paddingTop: SIZES.padding,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.padding,
  },
  sectionIcon: {
    marginRight: SIZES.padding / 2,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  plantCard: {
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding / 2,
  },
  plantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  plantDetails: {
    marginLeft: SIZES.padding,
    flex: 1,
  },
  plantName: {
    ...FONTS.h4,
    color: COLORS.textPrimary,
    marginBottom: 4,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  plantType: {
    ...FONTS.body4,
    color: COLORS.gray,
    marginBottom: 4,
    fontSize: 13,
    letterSpacing: 0.1,
  },
  potId: {
    ...FONTS.body4,
    color: COLORS.gray,
    marginBottom: 4,
    fontSize: 13,
    letterSpacing: 0.1,
  },
  plantDescription: {
    ...FONTS.body4,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginBottom: 4,
    fontSize: 13,
    letterSpacing: 0.1,
  },
  conditions: {
    marginTop: 4,
  },
  conditionText: {
    ...FONTS.body5,
    color: COLORS.textSecondary,
    fontSize: 12,
    letterSpacing: 0.1,
  },
  plantDates: {
    ...FONTS.body5,
    color: COLORS.gray,
    marginTop: 2,
    fontSize: 12,
    letterSpacing: 0.1,
  },
  noPlantsText: {
    ...FONTS.body4,
    color: COLORS.gray,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: SIZES.padding,
    fontSize: 13,
    letterSpacing: 0.1,
  },
  loadingIndicator: {
    marginTop: SIZES.padding,
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding * 2,
  },
  deleteModalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    width: '100%',
    maxWidth: 320,
    paddingHorizontal: SIZES.padding * 2,
    paddingVertical: SIZES.padding * 1.5,
    alignItems: 'center',
    elevation: 5,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  deleteModalIcon: {
    marginBottom: SIZES.padding,
    alignSelf: 'center',
  },
  deleteModalTitle: {
    ...FONTS.h2,
    color: COLORS.error,
    marginBottom: SIZES.padding,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
    width: '100%',
  },
  deleteModalText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SIZES.padding * 1.5,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2,
    width: '100%',
  },
  deleteModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: SIZES.padding,
  },
  deleteModalButton: {
    flex: 1,
    paddingVertical: SIZES.padding,
    paddingHorizontal: SIZES.padding * 1.5,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteModalCancelButton: {
    backgroundColor: COLORS.lightGray,
  },
  deleteModalConfirmButton: {
    backgroundColor: COLORS.error,
  },
  deleteModalCancelText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  deleteModalConfirmText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterButton: {
    flex: 1,
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.padding,
    marginHorizontal: SIZES.base / 2,
    borderRadius: SIZES.radius,
    backgroundColor: COLORS.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: COLORS.adminPrimary,
  },
  filterButtonText: {
    ...FONTS.body3,
    color: COLORS.gray,
    fontWeight: '600',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  filterButtonTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  createModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  createModalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: '80%',
    maxHeight: '90%',
  },
  createModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding * 1.5,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  createModalTitle: {
    ...FONTS.h2,
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  createModalCloseButton: {
    padding: SIZES.base,
  },
  createModalBody: {
    padding: SIZES.padding * 1.5,
  },
  createModalFooter: {
    flexDirection: 'row',
    padding: SIZES.padding * 1.5,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SIZES.padding,
  },
  inputGroup: {
    marginBottom: SIZES.padding * 1.5,
  },
  inputLabel: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding * 1.2,
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputIcon: {
    marginRight: SIZES.padding,
  },
  input: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    letterSpacing: 0.2,
    paddingVertical: SIZES.base,
  },
  eyeIcon: {
    padding: SIZES.base,
    marginLeft: SIZES.base,
  },
  adminToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginTop: SIZES.padding,
    marginBottom: SIZES.padding * 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminToggleActive: {
    backgroundColor: COLORS.adminPrimary,
    borderColor: COLORS.adminPrimary,
  },
  adminToggleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.padding,
  },
  adminToggleText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  createModalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.padding * 1.2,
    borderRadius: SIZES.radius,
    gap: SIZES.base,
  },
  createModalCancelButton: {
    backgroundColor: COLORS.lightGray,
  },
  createModalSubmitButton: {
    backgroundColor: COLORS.adminPrimary,
  },
  createModalCancelText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  createModalSubmitText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});

export default UsersScreen; 