import React, { useState } from 'react';
import { Alert } from 'react-native';
import { EmailAuthProvider, reauthenticateWithCredential, linkWithCredential, updateUserProfile } from 'firebase/auth';
import { useAuth } from '../../contexts/AuthContext';

const SettingsScreen = () => {
  const { user, auth } = useAuth();
  const [authPassword, setAuthPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [linkedEmails, setLinkedEmails] = useState(user.email ? [user.email] : []);

  const handleAddEmail = async () => {
    if (!authPassword) {
      setAuthError('Please enter your current password');
      return;
    }

    if (!validateEmailField()) {
      return;
    }

    try {
      setLoading(true);
      setAuthError('');

      // Reauthenticate user with primary email
      const primaryCredential = EmailAuthProvider.credential(user.email, authPassword);
      await reauthenticateWithCredential(auth.currentUser, primaryCredential);

      // Create a new credential for the new email using the same password
      const newEmailCredential = EmailAuthProvider.credential(newEmail, authPassword);

      // Link the new email credential to the user's account
      await linkWithCredential(auth.currentUser, newEmailCredential);
      
      // Add new email to linked emails in profile
      const updatedLinkedEmails = [...linkedEmails, newEmail];
      
      // Create a proper data object for the profile update
      const profileData = {
        linkedEmails: updatedLinkedEmails,
        updatedAt: new Date().toISOString()
      };

      // Update the profile
      await updateUserProfile(user.uid, profileData);

      setLinkedEmails(updatedLinkedEmails);
      setNewEmail('');
      setShowAuthModal(false);
      setAuthPassword('');
      
      Alert.alert(
        'Success',
        'New email added successfully. You can now sign in using either email with the same password.',
        [
          {
            text: 'OK',
            onPress: () => {
              setShowAuthModal(false);
              setAuthPassword('');
            }
          }
        ]
      );

    } catch (error) {
      console.error('Add email error:', error);
      if (error.code === 'auth/wrong-password') {
        setAuthError('Incorrect password');
      } else if (error.code === 'auth/requires-recent-login') {
        setAuthError('Please sign out and sign in again to add an email');
      } else if (error.code === 'auth/email-already-in-use') {
        setAuthError('This email is already in use by another account');
      } else if (error.code === 'auth/invalid-credential') {
        setAuthError('Invalid credentials. Please try again.');
      } else if (error.code === 'auth/operation-not-allowed') {
        setAuthError('Please verify your email first by clicking the link in your inbox');
      } else {
        setAuthError(error.message || 'Failed to add email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const validateEmailField = () => {
    // Implement your validation logic here
    return true; // Placeholder return, actual implementation needed
  };

  return (
    <div>
      {/* Render your component content here */}
    </div>
  );
};

export default SettingsScreen; 