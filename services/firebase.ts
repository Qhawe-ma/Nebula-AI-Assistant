import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged, User } from "firebase/auth";
import { getDatabase, ref, set, get, child, update } from "firebase/database";

// NOTE: In a real production environment, these keys would be strictly environment variables.
// Updated with provided keys.
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyBCahWM8b0448B4p0C13CXd_lsV5ypeAWU",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || "nebula-b2811.firebaseapp.com",
  databaseURL: process.env.FIREBASE_DATABASE_URL || "https://nebula-b2811-default-rtdb.firebaseio.com",
  projectId: process.env.FIREBASE_PROJECT_ID || "nebula-b2811",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "nebula-b2811.firebasestorage.app",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "917644447138",
  appId: process.env.FIREBASE_APP_ID || "1:917644447138:web:b1cbddd5e32d8657c676fb",
  measurementId: "G-6DYP4N59R8"
};

// Check if we are in a mock/demo environment due to missing keys
// Since we now have valid keys in the config fallback, this will typically be false unless explicitly set to mock-key
const isMock = firebaseConfig.apiKey === "mock-key";

let app;
let auth: any;
let db: any;
let googleProvider: any;

if (!isMock) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getDatabase(app);
    googleProvider = new GoogleAuthProvider();
    // Add scopes for Google integration
    googleProvider.addScope('https://www.googleapis.com/auth/calendar.readonly');
    googleProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');
    googleProvider.addScope('https://www.googleapis.com/auth/drive.readonly');
  } catch (error) {
    console.error("Firebase initialization error:", error);
    // Fallback to mock if initialization fails
  }
}

// Helper to run the mock login flow
const performMockLogin = async () => {
  console.warn("Entering Mock/Demo Mode (Network or Domain Issue detected)...");
  await new Promise(resolve => setTimeout(resolve, 800)); // Simulate network
  
  const mockUser = {
    uid: "demo-user-123",
    displayName: "Demo User",
    email: "demo@example.com",
    photoURL: "https://ui-avatars.com/api/?name=Demo+User&background=0D8ABC&color=fff"
  };
  
  // Persist mock session
  localStorage.setItem('nebula_demo_user', JSON.stringify(mockUser));
  window.dispatchEvent(new CustomEvent('auth-change', { detail: mockUser }));
  
  return mockUser;
};

export const signInWithGoogle = async () => {
  // If explicitly set to mock, or initialization failed
  if (isMock || !auth) {
    return performMockLogin();
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    
    // Create user profile in DB if not exists
    const user = result.user;
    if (db) {
      try {
        const userRef = ref(db, `users/${user.uid}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) {
          await set(userRef, {
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            connectedServices: {
              gmail: false,
              calendar: false,
              drive: false
            }
          });
        }
      } catch (dbError) {
        console.warn("Database write failed, continuing with auth only:", dbError);
      }
    }
    return user;
  } catch (error: any) {
    console.error("Error signing in:", error.code, error.message);
    
    // Handle "auth/unauthorized-domain" specifically
    // This happens if the current domain (e.g. localhost, preview url) is not whitelisted in Firebase Console
    if (error.code === 'auth/unauthorized-domain' || error.code === 'auth/operation-not-allowed') {
       console.warn("Domain not authorized in Firebase Console. Falling back to Mock Mode for functionality.");
       return performMockLogin();
    }

    throw error;
  }
};

export const logout = async () => {
  // Handle mock logout
  const stored = localStorage.getItem('nebula_demo_user');
  if (stored || isMock || !auth) {
    localStorage.removeItem('nebula_demo_user');
    window.dispatchEvent(new CustomEvent('auth-change', { detail: null }));
    if (!auth) return; // Return early if no real auth exists
  }
  
  // Try real logout if auth exists
  try {
    return await firebaseSignOut(auth);
  } catch (e) {
    console.warn("Firebase signout failed (likely mock mode active)", e);
  }
};

// Custom subscription wrapper to handle both Real and Mock auth states
export const subscribeToAuth = (callback: (user: User | null | any) => void) => {
  let unsubscribeFirebase = () => {};

  // 1. Check Local Storage (Mock Session)
  const checkMockSession = () => {
    const stored = localStorage.getItem('nebula_demo_user');
    if (stored) {
      try {
        callback(JSON.parse(stored));
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  };

  // 2. Setup Firebase Listener if available
  if (auth && !isMock) {
    unsubscribeFirebase = onAuthStateChanged(auth, (user) => {
      // If we have a mock user in storage, ignore firebase updates to prevent flickering
      // unless firebase actually gives us a user (overriding mock)
      if (!user && checkMockSession()) {
        return;
      }
      callback(user);
    });
  } else {
    // Initial check for mock if firebase isn't there
    if (!checkMockSession()) callback(null);
  }

  // 3. Listen for manual mock events (login/logout from this tab)
  const mockHandler = (e: CustomEvent) => {
    callback(e.detail);
  };
  window.addEventListener('auth-change', mockHandler as any);

  return () => {
    unsubscribeFirebase();
    window.removeEventListener('auth-change', mockHandler as any);
  };
};

export { auth, db };