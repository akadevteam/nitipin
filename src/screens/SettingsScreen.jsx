import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import Header from '../components/Header';
import { colors, shadows } from '../theme/colors';
import { STORAGE_KEYS } from '../services/storageService';

export default function SettingsScreen({ navigation }) {
  const {
    currentUser,
    preferences,
    updateUserProfile,
    updatePreferences,
    resetPreferences,
    isHydrated,
    lastHydratedAt,
    storageSummary,
    rehydrateFromStorage,
    appState,
    lifecycleLogs,
    lastBackgroundAt,
    lastForegroundSyncAt,
    isAppStateListenerActive,
    bookingDraft,
    performanceMetrics,
    bookings,
    refreshBackendData,
  } = useApp();

  const [nameDraft, setNameDraft] = useState(null);
  const [phoneDraft, setPhoneDraft] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const nameInput = nameDraft ?? currentUser?.name ?? '';
  const phoneInput = phoneDraft ?? currentUser?.phone ?? '';

  const isDark = preferences.theme === 'dark';
  const palette = isDark
    ? {
        bg: '#0F172A',
        card: '#1E293B',
        border: '#334155',
        text: '#F8FAFC',
        sub: '#94A3B8',
        inputBg: '#0F172A',
      }
    : {
        bg: colors.background,
        card: colors.white,
        border: colors.neutral200,
        text: colors.neutral900,
        sub: colors.neutral500,
        inputBg: colors.neutral100,
      };

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) {
      Alert.alert('Validasi', 'Nama pengguna tidak boleh kosong.');
      return;
    }
    setSavingProfile(true);
    await updateUserProfile({ name: nameInput, phone: phoneInput });
    setNameDraft(null);
    setPhoneDraft(null);
    setSavingProfile(false);
    Alert.alert(
      'Profil Diperbarui',
      'Nama & nomor HP diperbarui di Global State dan otomatis sinkron di Beranda, Profil, serta Pengaturan.'
    );
  };

  const handleRehydrate = async () => {
    await rehydrateFromStorage();
    Alert.alert('Rehydration Selesai', 'State berhasil dimuat ulang dari AsyncStorage.');
  };

  const handleResetPrefs = () => {
    Alert.alert('Reset Preferensi', 'Kembalikan preferensi tema & lifecycle ke bawaan?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          await resetPreferences();
          Alert.alert('Berhasil', 'Preferensi tersimpan telah dihapus dan dikembalikan ke default.');
        },
      },
    ]);
  };

  const appStateColor =
    appState === 'active'
      ? colors.secondary
      : appState === 'inactive'
      ? colors.warning
      : colors.purple;

  const appStateBg =
    appState === 'active'
      ? colors.secondaryLight
      : appState === 'inactive'
      ? colors.warningLight
      : colors.purpleLight;

  const storageKeyLabels = [
    { key: STORAGE_KEYS.USER_SESSION, label: 'Sesi User (tanpa password)' },
    { key: STORAGE_KEYS.PROFILE_OVERRIDES, label: 'Perubahan Profil Lokal' },
    { key: STORAGE_KEYS.PREFERENCES, label: 'Preferensi Tema & Sync' },
    { key: STORAGE_KEYS.BOOKING_DRAFT, label: 'Draft Form Booking' },
    { key: STORAGE_KEYS.BOOKINGS_CACHE, label: 'Cache Data Booking' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['bottom']}>
      <Header
        title="Pengaturan & Lifecycle"
        subtitle="Global State · AsyncStorage · AppState"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── SECTION 1: GLOBAL STATE (PROFIL PENGGUNA) ── */}
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>TASK 01 · GLOBAL STATE</Text>
            </View>
            <Text style={[styles.syncHint, { color: colors.secondary }]}>● Tersinkron Lintas Layar</Text>
          </View>

          <Text style={[styles.cardTitle, { color: palette.text }]}>Data Pengguna Bersama</Text>
          <Text style={[styles.cardDesc, { color: palette.sub }]}>
            Perubahan di sini memperbarui satu sumber state (Context API) sehingga Beranda, Profil, dan Pengaturan langsung berubah bersamaan.
          </Text>

          <Text style={[styles.label, { color: palette.sub }]}>Nama Pengguna</Text>
          <TextInput
            style={[styles.input, { backgroundColor: palette.inputBg, color: palette.text, borderColor: palette.border }]}
            value={nameInput}
            onChangeText={setNameDraft}
            placeholder="Masukkan nama lengkap"
            placeholderTextColor={palette.sub}
          />

          <Text style={[styles.label, { color: palette.sub }]}>Nomor HP</Text>
          <TextInput
            style={[styles.input, { backgroundColor: palette.inputBg, color: palette.text, borderColor: palette.border }]}
            value={phoneInput}
            onChangeText={setPhoneDraft}
            placeholder="08xxxxxxxxxx"
            keyboardType="phone-pad"
            placeholderTextColor={palette.sub}
          />

          <TouchableOpacity
            style={[styles.primaryBtn, savingProfile && { opacity: 0.7 }]}
            onPress={handleSaveProfile}
            disabled={savingProfile}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle-outline" size={18} color={colors.white} />
            <Text style={styles.primaryBtnText}>
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil ke Global State'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── SECTION 2: STATE PERSISTENCE (ASYNCSTORAGE) ── */}
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.badge, { backgroundColor: colors.warningLight }]}>
              <Text style={[styles.badgeText, { color: '#92400E' }]}>TASK 02 · PERSISTENCE</Text>
            </View>
            <Text style={[styles.syncHint, { color: isHydrated ? colors.secondary : colors.warning }]}>
              {isHydrated ? `Hydrated ${lastHydratedAt || ''}` : 'Hydrating...'}
            </Text>
          </View>

          <Text style={[styles.cardTitle, { color: palette.text }]}>Preferensi & Penyimpanan Lokal</Text>
          <Text style={[styles.cardDesc, { color: palette.sub }]}>
            Nilai disimpan ke AsyncStorage dan dipulihkan otomatis (Rehydration) saat aplikasi ditutup lalu dibuka kembali.
          </Text>

          {/* Pilihan Tema */}
          <Text style={[styles.label, { color: palette.sub }]}>Tema Tampilan</Text>
          <View style={styles.themeRow}>
            <TouchableOpacity
              style={[
                styles.themeOption,
                { borderColor: !isDark ? colors.primary : palette.border },
                !isDark && styles.themeOptionActive,
              ]}
              onPress={() => updatePreferences({ theme: 'light' })}
              activeOpacity={0.8}
            >
              <Ionicons name="sunny-outline" size={18} color={!isDark ? colors.primary : palette.sub} />
              <Text style={[styles.themeText, { color: !isDark ? colors.primary : palette.text }]}>
                Terang
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOption,
                { borderColor: isDark ? colors.primary : palette.border },
                isDark && { backgroundColor: '#172554', borderColor: colors.primary },
              ]}
              onPress={() => updatePreferences({ theme: 'dark' })}
              activeOpacity={0.8}
            >
              <Ionicons name="moon-outline" size={18} color={isDark ? '#93C5FD' : palette.sub} />
              <Text style={[styles.themeText, { color: isDark ? '#93C5FD' : palette.text }]}>
                Gelap
              </Text>
            </TouchableOpacity>
          </View>

          {/* Toggle Preferensi */}
          <View style={[styles.switchRow, { borderColor: palette.border }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.switchTitle, { color: palette.text }]}>Auto-Sync saat Foreground</Text>
              <Text style={[styles.switchSub, { color: palette.sub }]}>
                Muat ulang data booking saat kembali ke aplikasi
              </Text>
            </View>
            <Switch
              value={preferences.autoSyncOnForeground}
              onValueChange={(val) => updatePreferences({ autoSyncOnForeground: val })}
              trackColor={{ false: colors.neutral300, true: colors.primary }}
            />
          </View>

          <View style={[styles.switchRow, { borderColor: palette.border }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.switchTitle, { color: palette.text }]}>Simpan Draft Booking Otomatis</Text>
              <Text style={[styles.switchSub, { color: palette.sub }]}>
                Amankan isian form saat pindah ke background
              </Text>
            </View>
            <Switch
              value={preferences.autoSaveDraft}
              onValueChange={(val) => updatePreferences({ autoSaveDraft: val })}
              trackColor={{ false: colors.neutral300, true: colors.primary }}
            />
          </View>

          {/* Status Key AsyncStorage */}
          <View style={[styles.storageBox, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
            <Text style={[styles.storageBoxTitle, { color: palette.text }]}>
              Status Key AsyncStorage {bookingDraft ? '· Draft Aktif' : ''}
            </Text>
            {storageKeyLabels.map((item) => {
              const saved = Boolean(storageSummary[item.key]);
              return (
                <View key={item.key} style={styles.storageRow}>
                  <Ionicons
                    name={saved ? 'checkmark-circle' : 'ellipse-outline'}
                    size={14}
                    color={saved ? colors.secondary : palette.sub}
                  />
                  <Text style={[styles.storageLabel, { color: palette.sub }]}>{item.label}</Text>
                  <Text style={[styles.storageState, { color: saved ? colors.secondary : palette.sub }]}>
                    {saved ? 'Tersimpan' : 'Kosong'}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: colors.primary }]}
              onPress={handleRehydrate}
              activeOpacity={0.8}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.primary} />
              <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>Muat Ulang (Rehydrate)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: colors.danger }]}
              onPress={handleResetPrefs}
              activeOpacity={0.8}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={[styles.secondaryBtnText, { color: colors.danger }]}>Reset Preferensi</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── SECTION 3: APP LIFECYCLE (APPSTATE) ── */}
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.badge, { backgroundColor: colors.purpleLight }]}>
              <Text style={[styles.badgeText, { color: colors.purple }]}>TASK 03 · APP LIFECYCLE</Text>
            </View>
            <View style={[styles.stateChip, { backgroundColor: appStateBg }]}>
              <View style={[styles.stateDot, { backgroundColor: appStateColor }]} />
              <Text style={[styles.stateChipText, { color: appStateColor }]}>
                {String(appState).toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, { color: palette.text }]}>Monitor AppState React Native</Text>
          <Text style={[styles.cardDesc, { color: palette.sub }]}>
            Coba keluar sementara ke home screen / WhatsApp lalu kembali ke NITIPIN. Transisi background dan foreground akan tercatat otomatis.
          </Text>

          <View style={[styles.metaGrid, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: palette.sub }]}>Listener AppState</Text>
              <Text style={[styles.metaValue, { color: isAppStateListenerActive ? colors.secondary : colors.danger }]}>
                {isAppStateListenerActive ? 'Aktif (Cleanup siap)' : 'Nonaktif'}
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: palette.sub }]}>Terakhir Background</Text>
              <Text style={[styles.metaValue, { color: palette.text }]}>{lastBackgroundAt || '-'}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: palette.sub }]}>Sync Foreground</Text>
              <Text style={[styles.metaValue, { color: palette.text }]}>{lastForegroundSyncAt || '-'}</Text>
            </View>
          </View>

          <Text style={[styles.label, { color: palette.sub, marginTop: 12 }]}>Riwayat Transisi Lifecycle</Text>
          {lifecycleLogs.map((log) => (
            <View key={log.id} style={[styles.logItem, { borderColor: palette.border }]}>
              <View style={styles.logHeader}>
                <Text style={[styles.logTransition, { color: colors.primary }]}>
                  {log.from} → {log.to}
                </Text>
                <Text style={[styles.logTime, { color: palette.sub }]}>{log.time}</Text>
              </View>
              <Text style={[styles.logAction, { color: palette.sub }]}>{log.action}</Text>
            </View>
          ))}
        </View>

        {/* ── SECTION 4: PERFORMANCE & MEMORY OPTIMIZATION (WEEK 13) ── */}
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.badge, { backgroundColor: colors.secondaryLight }]}>
              <Text style={[styles.badgeText, { color: colors.secondary }]}>WEEK 13 · PERFORMANCE</Text>
            </View>
            <Text style={[styles.syncHint, { color: colors.secondary }]}>● Teroptimasi</Text>
          </View>

          <Text style={[styles.cardTitle, { color: palette.text }]}>Monitoring Performa & Memori</Text>
          <Text style={[styles.cardDesc, { color: palette.sub }]}>
            Metrik runtime aplikasi, memoization rendering, virtualisasi FlatList, kompresi gambar, dan resource cleanup.
          </Text>

          <View style={[styles.metaGrid, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: palette.sub }]}>Hydration</Text>
              <Text style={[styles.metaValue, { color: colors.primary }]}>
                {performanceMetrics?.hydrationDurationMs || 0} ms
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: palette.sub }]}>Sync API</Text>
              <Text style={[styles.metaValue, { color: colors.secondary }]}>
                {performanceMetrics?.lastSyncDurationMs || 0} ms
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={[styles.metaLabel, { color: palette.sub }]}>Item Cache</Text>
              <Text style={[styles.metaValue, { color: palette.text }]}>{bookings?.length || 0} booking</Text>
            </View>
          </View>

          <View style={[styles.storageBox, { backgroundColor: palette.inputBg, borderColor: palette.border }]}>
            <Text style={[styles.storageBoxTitle, { color: palette.text }]}>Optimasi Aktif (Sprint 11)</Text>
            {[
              'Context Value & Callback (useMemo + useCallback)',
              'Card List Memoized (React.memo BookingCard & VehicleCard)',
              'FlatList Virtualization + Pagination (10 item/halaman)',
              'Resize & Kompresi Foto (maks 720px · JPEG 70%)',
              'Cleanup Listener, Timer & AbortController saat Unmount',
            ].map((item) => (
              <View key={item} style={styles.storageRow}>
                <Ionicons name="checkmark-circle" size={14} color={colors.secondary} />
                <Text style={[styles.storageLabel, { color: palette.sub }]}>{item}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.secondaryBtn, { borderColor: colors.primary, marginTop: 12 }]}
            onPress={async () => {
              await Promise.all([rehydrateFromStorage(), refreshBackendData()]);
              Alert.alert('Pengukuran Selesai', 'Hydration storage dan sinkronisasi API telah diukur ulang.');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="speedometer-outline" size={16} color={colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>Ukur Ulang Hydration & Sync API</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 16 },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  syncHint: { fontSize: 11, fontWeight: '700' },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  cardDesc: { fontSize: 12, lineHeight: 18, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 6,
  },
  primaryBtnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  themeRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  themeOptionActive: {
    backgroundColor: colors.primaryLight,
  },
  themeText: { fontSize: 13, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  switchTitle: { fontSize: 13, fontWeight: '700' },
  switchSub: { fontSize: 11, marginTop: 2 },
  storageBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    gap: 6,
  },
  storageBoxTitle: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  storageRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  storageLabel: { flex: 1, fontSize: 11 },
  storageState: { fontSize: 11, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
  },
  secondaryBtnText: { fontSize: 11, fontWeight: '700' },
  stateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stateDot: { width: 7, height: 7, borderRadius: 4 },
  stateChipText: { fontSize: 11, fontWeight: '800' },
  metaGrid: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  metaCell: { flex: 1 },
  metaLabel: { fontSize: 10, marginBottom: 2 },
  metaValue: { fontSize: 11, fontWeight: '700' },
  logItem: {
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  logTransition: { fontSize: 12, fontWeight: '700' },
  logTime: { fontSize: 11 },
  logAction: { fontSize: 11 },
});
