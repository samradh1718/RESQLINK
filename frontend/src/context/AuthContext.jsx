import React, { createContext, useState, useEffect, useCallback } from 'react';
import { auth, googleProvider, db } from '../services/firebase';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [volunteerProfile, setVolunteerProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch or Create Firestore Document
  const fetchProfileData = useCallback(async (firebaseUser) => {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);

      let userData;
      if (userSnap.exists()) {
        userData = userSnap.data();
      } else {
        // Document didn't exist (e.g., first time Google Login), create default
        userData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || 'User',
          role: 'user', // default role
          createdAt: serverTimestamp()
        };
        await setDoc(userRef, userData);
      }

      // 🚨 HARDCODED ADMIN LOGIC 🚨
      if (firebaseUser.email?.toLowerCase() === 'samradh12345@gmail.com' && userData.role !== 'admin') {
        userData.role = 'admin';
        await setDoc(userRef, { role: 'admin' }, { merge: true });
      }

      // Merge Firebase Auth info with Firestore Data
      setUser({ ...firebaseUser, ...userData });

      // If user is a volunteer, attempt to fetch volunteer profile
      if (userData.role === 'volunteer') {
        const volunteerRef = doc(db, 'volunteers', firebaseUser.uid);
        const volunteerSnap = await getDoc(volunteerRef);
        if (volunteerSnap.exists()) {
          setVolunteerProfile(volunteerSnap.data());
        } else {
          setVolunteerProfile(null);
        }
      } else {
        setVolunteerProfile(null);
      }

      setIsAuthenticated(true);
    } catch (error) {
      console.error('Failed to get or create Firestore profile data', error);
      setIsAuthenticated(false);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Enforce verified emails for standard signups
        if (!firebaseUser.emailVerified && firebaseUser.providerData[0]?.providerId === 'password') {
          setIsAuthenticated(false);
          setUser(null);
        } else {
          fetchProfileData(firebaseUser);
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
        setVolunteerProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchProfileData]);

  // Login with Email/Password
  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      // Check if email is verified
      if (!userCredential.user.emailVerified) {
        await signOut(auth);
        throw new Error('Please verify your email before logging in.');
      }
      return userCredential.user;
    } catch (err) {
      console.error('Login failed:', err.message);
      throw new Error(err.message || 'Failed to login');
    }
  };

  // Register with Email/Password
  const register = async (name, email, password) => {
    if (!email.toLowerCase().endsWith('@gmail.com')) {
      throw new Error('Only valid @gmail.com addresses are allowed.');
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      // Explicitly set the document on registration
      const userRef = doc(db, 'users', userCredential.user.uid);
      const initialRole = email.toLowerCase() === 'samradh12345@gmail.com' ? 'admin' : 'user';
      await setDoc(userRef, {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        name: name,
        role: initialRole,
        createdAt: serverTimestamp()
      });

      await sendEmailVerification(userCredential.user);

      // Sign out immediately so they have to verify first
      await signOut(auth);

      return userCredential.user;
    } catch (err) {
      console.error('Registration failed:', err.message);
      throw new Error(err.message || 'Failed to register');
    }
  };

  // Google Sign-In
  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;

      if (!email.toLowerCase().endsWith('@gmail.com')) {
        await result.user.delete(); // Remove the user from Firebase
        await signOut(auth);
        throw new Error('Only genuine @gmail.com accounts are allowed.');
      }

      // Note: Data persistence is handled via fetchProfileData logic automatically
      return result.user;
    } catch (err) {
      console.error('Google Sign-In failed:', err.message);
      throw new Error(err.message || 'Failed to sign in with Google');
    }
  };

  // Password Reset
  const resetPassword = async (email) => {
    if (!email) throw new Error("Please enter your email to reset the password.");
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      console.error('Password reset failed:', err.message);
      throw new Error(err.message || 'Failed to send password reset email.');
    }
  };

  // Create volunteer profile directly in Firestore
  const createVolunteerProfile = async (skills) => {
    if (!user) throw new Error('You must be logged in to create a volunteer profile.');

    try {
      // 1. Create/Update the volunteer document
      const volunteerRef = doc(db, 'volunteers', user.uid);
      await setDoc(volunteerRef, {
        uid: user.uid,
        email: user.email,
        name: user.name,
        skills: skills,
        isVerified: false,
        status: 'Pending',
        createdAt: serverTimestamp()
      });

      // Maintain 'user' role. Admin will upgrade to 'volunteer' upon verification.

      // Refresh local context
      await fetchProfileData(auth.currentUser);

    } catch (err) {
      console.error('Creating profile failed:', err.message);
      throw new Error('Failed to create volunteer profile in Firestore');
    }
  };

  // Logout
  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setVolunteerProfile(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        volunteerProfile,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        createVolunteerProfile,
        resetPassword,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};
