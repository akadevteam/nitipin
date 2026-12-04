// ============================================================
// STORAGE SERVICE — AsyncStorage Persistence Helper (Week 12)
// Menyimpan & memulihkan state penting secara lokal (Hydration)
// ============================================================
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export const STORAGE_KEYS = {
  USER_SESSION: '@nitipin/user_session',
  PROFILE_OVERRIDES: '@nitipin/profile_overrides',
  PREFERENCES: '@nitipin/preferences',
  BOOKING_DRAFT: '@nitipin/booking_draft',
  BOOKINGS_CACHE: '@nitipin/bookings_cache',
};

const SECURE_TOKEN_KEY = 'nitipin_auth_token';

export const DEFAULT_PREFERENCES = {
  theme: 'light', // 'light' | 'dark'
  autoSyncOnForeground: true,
  autoSaveDraft: true,
};

/**
 * Simpan data JSON ke AsyncStorage dengan aman
 */
export async function saveStorageItem(key, value) {
  try {
    const serialized = JSON.stringify(value);
    await AsyncStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.warn(`[Storage] Gagal menyimpan ${key}:`, err.message);
    return false;
  }
}

/**
 * Baca data JSON dari AsyncStorage dengan fallback default
 */
export async function loadStorageItem(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[Storage] Gagal membaca ${key}:`, err.message);
    return fallback;
  }
}

/**
 * Hapus satu key dari AsyncStorage
 */
export async function removeStorageItem(key) {
  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn(`[Storage] Gagal menghapus ${key}:`, err.message);
    return false;
  }
}

/**
 * Sanitasi object user agar password/rahasia tidak ikut tersimpan di storage lokal
 */
export function sanitizeUserForStorage(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

/**
 * Ambil ringkasan status key yang tersimpan di AsyncStorage untuk inspeksi
 */
export async function getStorageStatusSummary() {
  try {
    const entries = await AsyncStorage.multiGet(Object.values(STORAGE_KEYS));
    const summary = {};
    for (const [key, val] of entries) {
      summary[key] = val !== null;
    }
    return summary;
  } catch (err) {
    console.warn('[Storage] Gagal mengambil ringkasan storage:', err.message);
    return {};
  }
}

/**
 * Simpan JWT token terenkripsi via SecureStore (mobile) — tidak di plain AsyncStorage
 */
export async function saveSecureToken(token) {
  if (!token || Platform.OS === 'web') return false;
  try {
    await SecureStore.setItemAsync(SECURE_TOKEN_KEY, token);
    return true;
  } catch (err) {
    console.warn('[SecureStore] Gagal menyimpan token:', err.message);
    return false;
  }
}

/**
 * Muat JWT token terenkripsi saat hydration
 */
export async function loadSecureToken() {
  if (Platform.OS === 'web') return null;
  try {
    return await SecureStore.getItemAsync(SECURE_TOKEN_KEY);
  } catch (err) {
    console.warn('[SecureStore] Gagal membaca token:', err.message);
    return null;
  }
}

/**
 * Hapus JWT token terenkripsi saat logout
 */
export async function clearSecureToken() {
  if (Platform.OS === 'web') return false;
  try {
    await SecureStore.deleteItemAsync(SECURE_TOKEN_KEY);
    return true;
  } catch (err) {
    console.warn('[SecureStore] Gagal menghapus token:', err.message);
    return false;
  }
}
