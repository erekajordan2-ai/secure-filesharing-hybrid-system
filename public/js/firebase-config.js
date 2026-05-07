// ============================================
// firebase-config.js
// Firebase configuration with Compat SDK
// Using global firebase object from CDN
// ============================================

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuz2XV9azVTKNHbo3HGtIAak6G8tQ0qHk",
  authDomain: "fileshare-e2620.firebaseapp.com",
  projectId: "fileshare-e2620",
  storageBucket: "fileshare-e2620.firebasestorage.app",
  messagingSenderId: "505093554321",
  appId: "1:505093554321:web:22b128b7f61b6ec881ff30"
};

// Initialize Firebase (using compat SDK)
firebase.initializeApp(firebaseConfig);

// Expose global references for use in auth.js and dashboard.js
const auth = firebase.auth();
const db   = firebase.firestore();


// Only available on dashboard (storage SDK loaded there)
let storage;
try { storage = firebase.storage(); } catch(e) {}
