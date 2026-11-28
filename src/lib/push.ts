import { getApp } from 'firebase/app';
import { signOut } from 'firebase/auth';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { auth, db } from './firebase';

const DEVICE_KEY = 'ourcircle_push_device';
const platform = Capacitor.getPlatform() as 'web' | 'ios' | 'android';
const native = Capacitor.isNativePlatform();

async function webToken(): Promise<string | null> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  // shortcut: no VAPID key means web push stays off, set VITE_FIREBASE_VAPID_KEY to enable
  if (!vapidKey || !(await isSupported())) return null;
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  return getToken(getMessaging(getApp()), { vapidKey, serviceWorkerRegistration });
}

async function nativeToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    void PushNotifications.addListener('registration', (t) => resolve(t.value));
    void PushNotifications.addListener('registrationError', (e) => reject(new Error(e.error)));
    void PushNotifications.register();
  });
}

export function pushSupported(): boolean {
  return native || (typeof window !== 'undefined' && 'Notification' in window);
}

export function pushPermission(): NotificationPermission | 'unsupported' {
  if (native || !pushSupported()) return native ? 'default' : 'unsupported';
  return Notification.permission;
}

/** Ask for permission, then register this device so other members' actions can reach it. */
export async function enablePush(uid: string): Promise<NotificationPermission | 'unsupported'> {
  if (!pushSupported()) return 'unsupported';
  const result = native
    ? (await PushNotifications.requestPermissions()).receive
    : await Notification.requestPermission();
  if (result !== 'granted') return result === 'denied' ? 'denied' : 'default';

  const token = native ? await nativeToken() : await webToken();
  if (token) {
    // Token chars are already id-safe except ':' and '.', and the tail is random.
    const id = token.replace(/[^a-zA-Z0-9_-]/g, '_').slice(-100);
    await setDoc(doc(db, 'users', uid, 'devices', id), {
      token,
      platform,
      updatedAt: serverTimestamp(),
    });
    localStorage.setItem(DEVICE_KEY, `${uid}/${id}`);
  }
  return 'granted';
}

/** Unregister this device, then sign out, so a shared phone never gets the old account's pushes. */
export async function signOutAndUnregister(): Promise<void> {
  try {
    const saved = localStorage.getItem(DEVICE_KEY);
    if (saved) {
      const [uid, id] = saved.split('/');
      await deleteDoc(doc(db, 'users', uid, 'devices', id));
      localStorage.removeItem(DEVICE_KEY);
    }
    if (native) await PushNotifications.unregister();
    else if (await isSupported()) await deleteToken(getMessaging(getApp()));
  } catch {
    // Offline or never registered: sign-out must still work. Dead tokens are pruned server-side.
  }
  await signOut(auth);
}
