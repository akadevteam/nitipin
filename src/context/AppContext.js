// ============================================================
// APP CONTEXT — Global State, Persistence & App Lifecycle
// Hybrid (Real API Backend + Local Fallback + AsyncStorage)
// ============================================================
import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AppState, Platform } from 'react-native';
import {
  dummyUsers,
  initialBookings,
  initialMonitoring,
  HARGA_PER_HARI,
} from '../data/dummyData';
import { api } from '../services/api';
import {
  STORAGE_KEYS,
  DEFAULT_PREFERENCES,
  saveStorageItem,
  loadStorageItem,
  removeStorageItem,
  sanitizeUserForStorage,
  getStorageStatusSummary,
  saveSecureToken,
  loadSecureToken,
  clearSecureToken,
} from '../services/storageService';

const AppContext = createContext(null);

const formatTimeNow = () => {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
};

const createUniqueId = (prefix) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export const AppProvider = ({ children }) => {
  // ── Global State (Task 01) ──────────────────────────────────
  const [currentUser, setCurrentUser] = useState(null);
  const [registeredUsers, setRegisteredUsers] = useState(dummyUsers);
  const [bookings, setBookings] = useState(initialBookings);
  const [monitoringData, setMonitoringData] = useState(initialMonitoring);
  const [isBackendConnected, setIsBackendConnected] = useState(false);

  // Preferensi aplikasi global (dibagikan ke Home, Profile, Settings)
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [profileOverrides, setProfileOverrides] = useState({});
  const [bookingDraft, setBookingDraft] = useState(null);

  // ── Persistence / Hydration State (Task 02) ─────────────────
  const [isHydrated, setIsHydrated] = useState(false);
  const [lastHydratedAt, setLastHydratedAt] = useState(null);
  const [storageSummary, setStorageSummary] = useState({});
  const [performanceMetrics, setPerformanceMetrics] = useState({
    hydrationDurationMs: 0,
    lastSyncDurationMs: 0,
  });

  // ── App Lifecycle State (Task 03) ───────────────────────────
  const [appState, setAppState] = useState(AppState.currentState || 'active');
  const [lastBackgroundAt, setLastBackgroundAt] = useState(null);
  const [lastForegroundSyncAt, setLastForegroundSyncAt] = useState(null);
  const [isAppStateListenerActive, setIsAppStateListenerActive] = useState(true);
  const [lifecycleLogs, setLifecycleLogs] = useState(() => [
    {
      id: 'lc-init',
      from: 'launch',
      to: AppState.currentState || 'active',
      time: formatTimeNow(),
      action: 'Aplikasi dimulai & listener AppState siap',
    },
  ]);

  // Refs agar listener AppState selalu membaca state terbaru tanpa re-subscribe berulang
  const appStateRef = useRef(AppState.currentState || 'active');
  const currentUserRef = useRef(currentUser);
  const preferencesRef = useRef(preferences);
  const bookingDraftRef = useRef(bookingDraft);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  useEffect(() => {
    bookingDraftRef.current = bookingDraft;
  }, [bookingDraft]);

  const refreshStorageSummary = useCallback(async () => {
    const summary = await getStorageStatusSummary();
    setStorageSummary(summary);
    return summary;
  }, []);

  // Sync data dari backend saat user login / kembali ke foreground
  const refreshBackendData = useCallback(async () => {
    const startMs = Date.now();
    try {
      const serverBookings = await api.getBookings();
      if (Array.isArray(serverBookings)) {
        setBookings(serverBookings);
        setIsBackendConnected(true);

        // Ambil data monitoring untuk setiap booking dari backend
        for (const b of serverBookings) {
          try {
            const m = await api.getMonitoring(b.id);
            if (m && m.id) {
              setMonitoringData((prev) => {
                const exists = prev.find((item) => item.bookingId === b.id);
                if (exists) {
                  return prev.map((item) => (item.bookingId === b.id ? { ...item, ...m } : item));
                }
                return [...prev, m];
              });
            }
          } catch (_err) {
            // Belum ada data monitoring untuk booking ini
          }
        }
      }
      setPerformanceMetrics((prev) => ({ ...prev, lastSyncDurationMs: Date.now() - startMs }));
    } catch (_e) {
      // Backend mungkin belum running atau offline
      setIsBackendConnected(false);
    }
  }, []);

  // ── HYDRATION SAAT LAUNCH (Task 02) ─────────────────────────
  const rehydrateFromStorage = useCallback(async () => {
    const startMs = Date.now();
    try {
      const [
        savedPrefs,
        savedOverrides,
        savedUser,
        savedDraft,
        savedBookings,
        savedToken,
      ] = await Promise.all([
        loadStorageItem(STORAGE_KEYS.PREFERENCES, null),
        loadStorageItem(STORAGE_KEYS.PROFILE_OVERRIDES, {}),
        loadStorageItem(STORAGE_KEYS.USER_SESSION, null),
        loadStorageItem(STORAGE_KEYS.BOOKING_DRAFT, null),
        loadStorageItem(STORAGE_KEYS.BOOKINGS_CACHE, null),
        loadSecureToken(),
      ]);

      if (savedPrefs && typeof savedPrefs === 'object') {
        setPreferences({ ...DEFAULT_PREFERENCES, ...savedPrefs });
      }

      const overridesMap = savedOverrides && typeof savedOverrides === 'object' ? savedOverrides : {};
      setProfileOverrides(overridesMap);

      if (Object.keys(overridesMap).length > 0) {
        setRegisteredUsers((prev) =>
          prev.map((u) => (overridesMap[u.id] ? { ...u, ...overridesMap[u.id] } : u))
        );
      }

      if (savedBookings && Array.isArray(savedBookings) && savedBookings.length > 0) {
        setBookings(savedBookings);
      }

      if (savedDraft && typeof savedDraft === 'object') {
        setBookingDraft(savedDraft);
      }

      if (savedToken) {
        api.setToken(savedToken);
      }

      if (savedUser && savedUser.id) {
        if (Platform.OS !== 'web' && !savedToken) {
          // Sesi lama tanpa token JWT — hapus agar user login ulang mendapat token valid
          await removeStorageItem(STORAGE_KEYS.USER_SESSION);
        } else {
          const override = overridesMap[savedUser.id] || {};
          setCurrentUser({ ...savedUser, ...override });
        }
      }

      setLastHydratedAt(formatTimeNow());
      setPerformanceMetrics((prev) => ({ ...prev, hydrationDurationMs: Date.now() - startMs }));
      await refreshStorageSummary();
    } catch (err) {
      console.warn('[Hydration] Gagal memulihkan state dari AsyncStorage:', err.message);
    } finally {
      setIsHydrated(true);
    }
  }, [refreshStorageSummary]);

  useEffect(() => {
    const task = Promise.resolve().then(() => rehydrateFromStorage());
    return () => task;
  }, [rehydrateFromStorage]);

  // Persist bookings cache lokal ketika bookings berubah setelah hydration
  useEffect(() => {
    if (!isHydrated) return;
    saveStorageItem(STORAGE_KEYS.BOOKINGS_CACHE, bookings).then(refreshStorageSummary);
  }, [bookings, isHydrated, refreshStorageSummary]);

  useEffect(() => {
    if (currentUser) {
      Promise.resolve().then(() => refreshBackendData());
    }
  }, [currentUser, refreshBackendData]);

  // ── APP LIFECYCLE LISTENER & CLEANUP (Task 03) ──────────────
  useEffect(() => {
    Promise.resolve().then(() => setIsAppStateListenerActive(true));

    const handleAppStateChange = async (nextAppState) => {
      const prevAppState = appStateRef.current;
      appStateRef.current = nextAppState;
      setAppState(nextAppState);

      if (prevAppState === nextAppState) return;

      const time = formatTimeNow();

      // Saat aplikasi berpindah ke background atau inactive: simpan state penting
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        setLastBackgroundAt(time);
        await saveStorageItem(STORAGE_KEYS.PREFERENCES, preferencesRef.current);

        if (preferencesRef.current.autoSaveDraft && bookingDraftRef.current) {
          await saveStorageItem(STORAGE_KEYS.BOOKING_DRAFT, bookingDraftRef.current);
        }

        if (currentUserRef.current) {
          await saveStorageItem(
            STORAGE_KEYS.USER_SESSION,
            sanitizeUserForStorage(currentUserRef.current)
          );
        }

        await refreshStorageSummary();

        setLifecycleLogs((prev) => [
          {
            id: `lc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            from: prevAppState,
            to: nextAppState,
            time,
            action: 'Menyimpan preferensi, sesi & draft ke AsyncStorage',
          },
          ...prev.slice(0, 14),
        ]);
      }

      // Saat aplikasi kembali ke foreground (active): sinkronisasi & pulihkan UI
      if (
        (prevAppState === 'background' || prevAppState === 'inactive') &&
        nextAppState === 'active'
      ) {
        let syncNote = 'Aplikasi aktif kembali, state UI konsisten';

        if (currentUserRef.current && preferencesRef.current.autoSyncOnForeground) {
          setLastForegroundSyncAt(time);
          refreshBackendData();
          syncNote = 'Kembali ke foreground · Sinkronisasi data otomatis';
        }

        await refreshStorageSummary();

        setLifecycleLogs((prev) => [
          {
            id: `lc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            from: prevAppState,
            to: nextAppState,
            time,
            action: syncNote,
          },
          ...prev.slice(0, 14),
        ]);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // Cleanup wajib saat AppProvider unmount agar tidak terjadi listener ganda / memory leak
    return () => {
      setIsAppStateListenerActive(false);
      subscription.remove();
    };
  }, [refreshBackendData, refreshStorageSummary]);

  // ── AUTH ────────────────────────────────────────────────────
  const login = async (email, password) => {
    const trimmedEmail = email.trim().toLowerCase();

    // 1. Coba login ke Backend Nyata (REST API)
    try {
      const res = await api.login(trimmedEmail, password);
      if (res && res.token && res.user) {
        api.setToken(res.token);
        const mergedUser = {
          ...res.user,
          ...(profileOverrides[res.user.id] || {}),
        };
        setCurrentUser(mergedUser);
        setIsBackendConnected(true);
        await Promise.all([
          saveSecureToken(res.token),
          saveStorageItem(STORAGE_KEYS.USER_SESSION, sanitizeUserForStorage(mergedUser)),
        ]);
        await refreshStorageSummary();
        refreshBackendData();
        return { success: true, user: mergedUser };
      }
    } catch (err) {
      console.log('Login backend gagal/offline, fallback ke memori:', err.message);
    }

    // 2. Fallback jika backend offline / dummy dev
    const user = registeredUsers.find(
      (u) => u.email.toLowerCase() === trimmedEmail && u.password === password
    );
    if (user) {
      const mergedUser = {
        ...user,
        ...(profileOverrides[user.id] || {}),
      };
      setCurrentUser(mergedUser);
      await saveStorageItem(STORAGE_KEYS.USER_SESSION, sanitizeUserForStorage(mergedUser));
      await refreshStorageSummary();
      return { success: true, user: mergedUser };
    }
    return { success: false, message: 'Email atau password salah.' };
  };

  const logout = async () => {
    api.setToken(null);
    setCurrentUser(null);
    setBookingDraft(null);
    await Promise.all([
      clearSecureToken(),
      removeStorageItem(STORAGE_KEYS.USER_SESSION),
      removeStorageItem(STORAGE_KEYS.BOOKING_DRAFT),
    ]);
    await refreshStorageSummary();
  };

  const register = async (userData) => {
    // 1. Coba daftar ke Backend Nyata
    try {
      const res = await api.register(userData);
      if (res && res.token && res.user) {
        api.setToken(res.token);
        setCurrentUser(res.user);
        setIsBackendConnected(true);
        await Promise.all([
          saveSecureToken(res.token),
          saveStorageItem(STORAGE_KEYS.USER_SESSION, sanitizeUserForStorage(res.user)),
        ]);
        await refreshStorageSummary();
        return { success: true, user: res.user };
      }
    } catch (err) {
      console.log('Register backend gagal/offline, fallback ke lokal:', err.message);
    }

    // 2. Fallback lokal
    const exists = registeredUsers.find(
      (u) => u.email.toLowerCase() === userData.email.toLowerCase()
    );
    if (exists) {
      return { success: false, message: 'Email sudah terdaftar.' };
    }
    const newUser = {
      id: `u${Date.now()}`,
      name: userData.name,
      email: userData.email,
      password: userData.password,
      phone: userData.phone || '',
      role: 'customer',
    };
    setRegisteredUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    await saveStorageItem(STORAGE_KEYS.USER_SESSION, sanitizeUserForStorage(newUser));
    await refreshStorageSummary();
    return { success: true, user: newUser };
  };

  // ── GLOBAL PROFILE & PREFERENCES ACTIONS (Task 01 & 02) ──────
  const updateUserProfile = async (updates) => {
    if (!currentUser) return null;

    const cleanUpdates = {
      name: updates.name !== undefined ? updates.name.trim() : currentUser.name,
      phone: updates.phone !== undefined ? updates.phone.trim() : currentUser.phone,
    };

    const updatedUser = { ...currentUser, ...cleanUpdates };
    const nextOverrides = {
      ...profileOverrides,
      [currentUser.id]: {
        ...(profileOverrides[currentUser.id] || {}),
        ...cleanUpdates,
      },
    };

    // Perbarui single source of truth di Context agar Home, Profile, Settings langsung sinkron
    setCurrentUser(updatedUser);
    setProfileOverrides(nextOverrides);
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, ...cleanUpdates } : u))
    );
    setBookings((prev) =>
      prev.map((b) =>
        b.customerId === currentUser.id
          ? {
              ...b,
              customerName: cleanUpdates.name,
              customerPhone: cleanUpdates.phone || b.customerPhone,
            }
          : b
      )
    );

    // Simpan ke AsyncStorage (tanpa field sensitif)
    await Promise.all([
      saveStorageItem(STORAGE_KEYS.USER_SESSION, sanitizeUserForStorage(updatedUser)),
      saveStorageItem(STORAGE_KEYS.PROFILE_OVERRIDES, nextOverrides),
    ]);
    await refreshStorageSummary();

    return updatedUser;
  };

  const updatePreferences = async (updates) => {
    const nextPrefs = { ...preferences, ...updates };
    setPreferences(nextPrefs);
    await saveStorageItem(STORAGE_KEYS.PREFERENCES, nextPrefs);
    await refreshStorageSummary();
    return nextPrefs;
  };

  const resetPreferences = async () => {
    setPreferences(DEFAULT_PREFERENCES);
    await removeStorageItem(STORAGE_KEYS.PREFERENCES);
    await refreshStorageSummary();
  };

  const updateBookingDraft = async (draft) => {
    setBookingDraft(draft);
    if (preferences.autoSaveDraft) {
      if (draft) {
        await saveStorageItem(STORAGE_KEYS.BOOKING_DRAFT, draft);
      } else {
        await removeStorageItem(STORAGE_KEYS.BOOKING_DRAFT);
      }
      await refreshStorageSummary();
    }
  };

  const clearBookingDraft = async () => {
    setBookingDraft(null);
    await removeStorageItem(STORAGE_KEYS.BOOKING_DRAFT);
    await refreshStorageSummary();
  };

  // ── BOOKINGS ────────────────────────────────────────────────
  const addBooking = async (bookingData) => {
    const days = calculateDuration(bookingData.tanggalMasuk, bookingData.tanggalKeluar);
    const totalBiaya = days * HARGA_PER_HARI;

    // 1. Coba simpan ke Backend Nyata
    try {
      const serverBooking = await api.createBooking({
        nomorPolisi: bookingData.nomorPolisi,
        merek: bookingData.merek,
        warna: bookingData.warna,
        tanggalMasuk: bookingData.tanggalMasuk,
        tanggalKeluar: bookingData.tanggalKeluar,
        catatan: bookingData.catatan,
        fotoUri: bookingData.fotoUri,
      });

      if (serverBooking && serverBooking.id) {
        setBookings((prev) => [serverBooking, ...prev]);
        return serverBooking;
      }
    } catch (e) {
      console.log('Gagal menyimpan booking ke backend, fallback ke lokal:', e.message);
    }

    // 2. Fallback lokal
    const newBooking = {
      id: createUniqueId('b'),
      customerId: currentUser?.id || 'demo',
      customerName: currentUser?.name || 'Customer',
      customerPhone: currentUser?.phone || '-',
      status: 'menunggu_konfirmasi',
      lokasi: null,
      totalBiaya,
      metodePembayaran: null,
      createdAt: new Date().toISOString().split('T')[0],
      fotoIndex: 0,
      catatan: '',
      ...bookingData,
    };
    setBookings((prev) => [newBooking, ...prev]);
    return newBooking;
  };

  const updateBooking = async (bookingId, updates) => {
    // 1. Update state UI optimistik
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, ...updates } : b))
    );

    // 2. Coba update ke backend
    try {
      await api.updateBooking(bookingId, updates);
    } catch (e) {
      console.log('Update backend gagal, data tetap di lokal:', e.message);
    }
  };

  const getBookingById = useCallback(
    (bookingId) => bookings.find((b) => b.id === bookingId),
    [bookings]
  );

  const getBookingsByCustomer = useCallback(
    (customerId) => bookings.filter((b) => b.customerId === customerId),
    [bookings]
  );

  const getActiveBookingByCustomer = useCallback(
    (customerId) =>
      bookings.find(
        (b) =>
          b.customerId === customerId &&
          ['sedang_dititipkan', 'pembayaran_berhasil', 'dikonfirmasi', 'menunggu_konfirmasi', 'menunggu_pembayaran'].includes(b.status)
      ),
    [bookings]
  );

  // ── MONITORING ──────────────────────────────────────────────
  const addOrUpdateMonitoring = useCallback(async (entry) => {
    setMonitoringData((prev) => {
      const exists = prev.find((m) => m.bookingId === entry.bookingId);
      if (exists) {
        return prev.map((m) =>
          m.bookingId === entry.bookingId ? { ...m, ...entry } : m
        );
      }
      return [...prev, { id: createUniqueId('m'), ...entry }];
    });

    // Coba simpan ke server backend
    try {
      await api.saveMonitoring(entry);
    } catch (e) {
      console.log('Simpan monitoring ke backend gagal/offline:', e.message);
    }
  }, []);

  const getMonitoringByBookingId = useCallback(
    (bookingId) => monitoringData.find((m) => m.bookingId === bookingId),
    [monitoringData]
  );

  // ── HELPERS ─────────────────────────────────────────────────
  const calculateDuration = useCallback((start, end) => {
    const s = new Date(start);
    const e = new Date(end);
    const diff = Math.ceil((e - s) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, []);

  // Memoize value Context agar consumer tidak re-render saat tidak perlu (Week 13)
  const contextValue = useMemo(
    () => ({
      currentUser,
      bookings,
      monitoringData,
      isBackendConnected,
      // Global State & Preferences
      preferences,
      updateUserProfile,
      updatePreferences,
      resetPreferences,
      bookingDraft,
      updateBookingDraft,
      clearBookingDraft,
      // Persistence / Hydration
      isHydrated,
      lastHydratedAt,
      storageSummary,
      rehydrateFromStorage,
      refreshStorageSummary,
      // App Lifecycle & Performance
      appState,
      lifecycleLogs,
      lastBackgroundAt,
      lastForegroundSyncAt,
      isAppStateListenerActive,
      performanceMetrics,
      // Auth & Data Methods
      login,
      logout,
      register,
      addBooking,
      updateBooking,
      getBookingById,
      getBookingsByCustomer,
      getActiveBookingByCustomer,
      addOrUpdateMonitoring,
      getMonitoringByBookingId,
      calculateDuration,
      refreshBackendData,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      currentUser,
      bookings,
      monitoringData,
      isBackendConnected,
      preferences,
      bookingDraft,
      isHydrated,
      lastHydratedAt,
      storageSummary,
      appState,
      lifecycleLogs,
      lastBackgroundAt,
      lastForegroundSyncAt,
      isAppStateListenerActive,
      performanceMetrics,
      getBookingById,
      getBookingsByCustomer,
      getActiveBookingByCustomer,
      addOrUpdateMonitoring,
      getMonitoringByBookingId,
      calculateDuration,
      rehydrateFromStorage,
      refreshStorageSummary,
      refreshBackendData,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
