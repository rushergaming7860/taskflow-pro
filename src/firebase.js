import { initializeApp, getApps, getApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth'
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
} from 'firebase/firestore'

// Default Firebase Configuration
// Users can easily override this in Settings or via environment variables (.env)
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDemoTaskFlowKeyForPreview12345',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'taskflow-pro.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'taskflow-pro',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'taskflow-pro.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123456789012:web:demoappkey987654321',
}

// Retrieve custom config saved by user in localStorage if present
export function getSavedFirebaseConfig() {
  try {
    const custom = localStorage.getItem('taskflow_custom_firebase_config')
    if (custom) {
      const parsed = JSON.parse(custom)
      if (parsed.apiKey && parsed.projectId) {
        return parsed
      }
    }
  } catch (e) {
    console.warn('Failed to parse custom firebase config:', e)
  }
  return DEFAULT_FIREBASE_CONFIG
}

export function saveCustomFirebaseConfig(config) {
  try {
    localStorage.setItem('taskflow_custom_firebase_config', JSON.stringify(config))
  } catch (e) {
    console.error('Failed to save custom firebase config:', e)
  }
}

// Initialize Firebase
let app
let auth
let db
let googleProvider

export function initFirebase(customConfig = null) {
  const config = customConfig || getSavedFirebaseConfig()
  try {
    if (!getApps().length) {
      app = initializeApp(config)
    } else {
      app = getApp()
    }
    auth = getAuth(app)
    db = getFirestore(app)
    googleProvider = new GoogleAuthProvider()
    googleProvider.setCustomParameters({ prompt: 'select_account' })
  } catch (err) {
    console.warn('Firebase initialization warning:', err.message)
  }
  return { app, auth, db }
}

// Initialize on module load
initFirebase()

export { app, auth, db, googleProvider, onAuthStateChanged }

// ==========================================
// Authentication Helper Functions
// ==========================================

export async function loginWithGoogle() {
  if (!auth) initFirebase()
  try {
    const result = await signInWithPopup(auth, googleProvider)
    return { success: true, user: result.user }
  } catch (error) {
    console.error('Google Sign-in error:', error)
    return { success: false, error: formatAuthError(error) }
  }
}

export async function loginWithEmail(email, password) {
  if (!auth) initFirebase()
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password)
    return { success: true, user: result.user }
  } catch (error) {
    console.error('Email login error:', error)
    return { success: false, error: formatAuthError(error) }
  }
}

export async function registerWithEmail(email, password, displayName) {
  if (!auth) initFirebase()
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password)
    if (displayName && result.user) {
      await updateProfile(result.user, { displayName: displayName.trim() })
    }
    return { success: true, user: result.user }
  } catch (error) {
    console.error('Registration error:', error)
    return { success: false, error: formatAuthError(error) }
  }
}

export async function logoutUser() {
  if (!auth) return { success: true }
  try {
    await signOut(auth)
    return { success: true }
  } catch (error) {
    console.error('Logout error:', error)
    return { success: false, error: error.message }
  }
}

export async function resetPasswordEmail(email) {
  if (!auth) initFirebase()
  try {
    await sendPasswordResetEmail(auth, email.trim())
    return { success: true }
  } catch (error) {
    console.error('Password reset error:', error)
    return { success: false, error: formatAuthError(error) }
  }
}

// User-friendly error messages
function formatAuthError(error) {
  const code = error.code || ''
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check and try again.'
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again or reset your password.'
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Please sign in instead.'
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.'
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed. Please try again.'
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.'
    default:
      return error.message || 'Authentication failed. Please try again.'
  }
}

// ==========================================
// Cloud Firestore Data Sync Helpers
// ==========================================

export async function saveUserDataToFirestore(uid, data) {
  if (!db || !uid) return
  try {
    const userDocRef = doc(db, 'users', uid, 'data', 'workspace')
    await setDoc(userDocRef, {
      ...data,
      lastUpdated: new Date().toISOString(),
    }, { merge: true })
    return true
  } catch (err) {
    console.error('Firestore save error:', err)
    return false
  }
}

export async function getUserDataFromFirestore(uid) {
  if (!db || !uid) return null
  try {
    const userDocRef = doc(db, 'users', uid, 'data', 'workspace')
    const snapshot = await getDoc(userDocRef)
    if (snapshot.exists()) {
      return snapshot.data()
    }
    return null
  } catch (err) {
    console.error('Firestore fetch error:', err)
    return null
  }
}

export function subscribeToUserFirestore(uid, onData, onError) {
  if (!db || !uid) return () => {}
  try {
    const userDocRef = doc(db, 'users', uid, 'data', 'workspace')
    return onSnapshot(
      userDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          onData(snapshot.data())
        } else {
          onData(null)
        }
      },
      (err) => {
        console.error('Firestore subscription error:', err)
        if (onError) onError(err)
      }
    )
  } catch (err) {
    console.error('Firestore subscribe setup error:', err)
    return () => {}
  }
}
