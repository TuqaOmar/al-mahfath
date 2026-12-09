import { Capacitor } from '@capacitor/core';

// BUG-005: web push (service worker + FCM web) doesn't exist inside the Capacitor WebView.
// On Android, @capacitor/push-notifications returns an FCM registration token that the server's
// sendPush (firebase-admin messaging) already understands, so we register it the same way.
// iOS returns an APNs token that FCM can't use directly; it is skipped until an iOS project
// with Firebase Messaging exists.
const canUseNativePush = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

async function plugin() {
  const { PushNotifications } = await import('@capacitor/push-notifications');
  return PushNotifications;
}

export async function requestNativePushToken(getIdToken) {
  if (!canUseNativePush()) return null;
  const PushNotifications = await plugin();
  let status = await PushNotifications.checkPermissions();
  if (status.receive === 'prompt' || status.receive === 'prompt-with-rationale') status = await PushNotifications.requestPermissions();
  if (status.receive !== 'granted') return null;

  const token = await new Promise((resolve) => {
    let done = false;
    const finish = (value) => { if (!done) { done = true; resolve(value); } };
    PushNotifications.addListener('registration', ({ value }) => finish(value));
    PushNotifications.addListener('registrationError', (error) => { console.warn('Native push registration failed:', error?.error); finish(null); });
    PushNotifications.register().catch(() => finish(null));
    setTimeout(() => finish(null), 15000);
  });
  if (!token) return null;

  localStorage.setItem('almahfath_fcm_token', token);
  const idToken = getIdToken ? await getIdToken() : null;
  if (idToken) {
    // nativeApi.js sends this /api/ request to the deployed server.
    const response = await fetch('/api/notifications/register-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ token })
    });
    if (!response.ok) console.warn('Native push token registration failed:', response.status);
  }
  return token;
}

// Foreground notifications: same payload shape as the web onMessage callback.
export async function onNativeForegroundMessage(callback) {
  if (!canUseNativePush()) return null;
  const PushNotifications = await plugin();
  const received = await PushNotifications.addListener('pushNotificationReceived', (notification) => {
    callback?.({ notification: { title: notification.title, body: notification.body }, data: notification.data || {} });
  });
  // Tapping a notification opens the page it points to (data.url is a path inside the app).
  const tapped = await PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const url = notification?.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) window.location.assign(url);
  });
  return () => { received.remove(); tapped.remove(); };
}
