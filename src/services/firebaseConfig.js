// Firebase config now reads from Vite environment variables.
// Define these in your .env/.env.local as VITE_FIREBASE_...
// Existing literal values are kept as fallbacks so the app still runs without env.
const {
  VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID,
  VITE_FIREBASE_MEASUREMENT_ID,
} = import.meta.env || {}

export const firebaseConfig = {
  apiKey: VITE_FIREBASE_API_KEY || 'AIzaSyAYWWUY8ZhZAGmq8NRalO1gqLJOU0bFsOo',
  authDomain: VITE_FIREBASE_AUTH_DOMAIN || 'fisheriesreviewer-3ddf5.firebaseapp.com',
  projectId: VITE_FIREBASE_PROJECT_ID || 'fisheriesreviewer-3ddf5',
  storageBucket: VITE_FIREBASE_STORAGE_BUCKET || 'fisheriesreviewer-3ddf5.firebasestorage.app',
  messagingSenderId: VITE_FIREBASE_MESSAGING_SENDER_ID || '903559787972',
  appId: VITE_FIREBASE_APP_ID || '1:903559787972:web:febba385ab6ddf5ddfe091',
  measurementId: VITE_FIREBASE_MEASUREMENT_ID || 'G-0V68ZJZHD9',
}

export function isFirebaseConfigured() {
  return !!(firebaseConfig.apiKey && firebaseConfig.projectId)
}
