import { Capacitor } from '@capacitor/core';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';
import firebaseConfig from '../../firebase-applet-config.json';
import { resolveFirebaseTarget } from './firebaseEmulatorConfig';

// Pass only the variables this needs. Passing import.meta.env itself makes Vite inline
// every VITE_* variable into the public bundle (BUG-001: a Gemini key leaked that way).
const target = resolveFirebaseTarget({
  MODE: import.meta.env.MODE,
  DEV: import.meta.env.DEV,
  VITE_MA7FATH_EMULATOR: import.meta.env.VITE_MA7FATH_EMULATOR
}, window.location.hostname, firebaseConfig);

// On the deployed sites, sign-in pages are served from our own domain
// (vercel.json proxies /__/auth/* to firebaseapp.com). Mobile browsers isolate
// third-party storage, so a firebaseapp.com authDomain loses the Google result
// and the user lands back on the landing page signed out.
// Each host here must be listed as an Authorized redirect URI
// (https://<host>/__/auth/handler) on the Google OAuth web client.
const SAME_SITE_AUTH_HOSTS = ['al-mahfath.vercel.app'];
export const usesSameSiteAuth = !target.emulator && SAME_SITE_AUTH_HOSTS.includes(window.location.hostname);
const firebaseAppConfig = usesSameSiteAuth
  ? { ...target.config, authDomain: window.location.host }
  : target.config;

let app;
if (!getApps().length) {
  app = initializeApp(firebaseAppConfig);
} else {
  app = getApps()[0];
}

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app, target.config.firestoreDatabaseId || undefined);
export const storage = getStorage(app);
// The SDK retries a failing upload for up to 10 minutes by default, leaving the
// profile photo dialog stuck on "uploading"; fail after 30s with a visible error.
storage.maxUploadRetryTime = 30000;
storage.maxOperationRetryTime = 30000;
if (target.emulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}

// Firebase Cloud Messaging (FCM) Instance
let messagingInstance = null;

export async function getFcmMessaging() {
  if (target.emulator) return null;
  if (messagingInstance) return messagingInstance;
  try {
    const supported = await isSupported();
    if (supported && typeof window !== 'undefined') {
      messagingInstance = getMessaging(app);
    }
  } catch (err) {
    console.warn('FCM not supported in this browser context:', err?.message);
  }
  return messagingInstance;
}

// Request FCM Token for background push notifications
export async function requestFcmToken(userId = null) {
  try {
    // Native app: web push doesn't exist in the WebView; use the native plugin (BUG-005).
    if (Capacitor.isNativePlatform()) {
      const { requestNativePushToken } = await import('./nativePush.js');
      return await requestNativePushToken(() => auth.currentUser?.getIdToken());
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.log('Notification permission not granted:', permission);
      return null;
    }

    const msg = await getFcmMessaging();
    if (!msg) {
      console.log('Messaging not available on this browser');
      return null;
    }

    let swReg = null;
    if ('serviceWorker' in navigator) {
      try {
        swReg = await navigator.serviceWorker.ready;
      } catch (e) {
        console.warn('Service worker ready check warning:', e);
      }
    }

    const token = await getToken(msg, {
      serviceWorkerRegistration: swReg || undefined,
      vapidKey: 'BOsvnqeC6u84s29JVGyWTUEsGtptKDx9vpKR23ICE6sbFR3eR9LsKgl8Qd0IPxlYPxDRSh0F52TjIbXERvN40I0'
    });

    if (token) {
      console.log('Firebase Cloud Messaging (FCM) Token obtained:', token.substring(0, 15) + '...');
      localStorage.setItem('almahfath_fcm_token', token);

      // The server owns the token list (pushTokens) and sends the pushes; it needs the signed-in user.
      if (auth.currentUser) {
        try {
          const idToken = await auth.currentUser.getIdToken();
          const response = await fetch('/api/notifications/register-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
            body: JSON.stringify({ token })
          });
          if (!response.ok) console.warn('FCM token registration failed:', response.status);
        } catch (e) {
          console.warn('FCM token registration failed:', e?.message);
        }
      }

      return token;
    }
  } catch (error) {
    console.warn('Failed to get FCM token:', error);
  }
  return null;
}

// Foreground message listener
export async function onForegroundMessage(callback) {
  try {
    if (Capacitor.isNativePlatform()) {
      const { onNativeForegroundMessage } = await import('./nativePush.js');
      return await onNativeForegroundMessage(callback);
    }
    const msg = await getFcmMessaging();
    if (msg) {
      return onMessage(msg, (payload) => {
        console.log('[FCM] Foreground message received:', payload);
        if (callback) callback(payload);
      });
    }
  } catch (e) {
    console.warn('FCM onForegroundMessage error:', e);
  }
  return () => {};
}

// Anonymous auth disabled by default to prefer explicit login/signup

// Validate Firestore connection on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, '_connection_test_', 'health'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn('Firebase Firestore test connection offline mode.');
    }
  }
}
testConnection();
