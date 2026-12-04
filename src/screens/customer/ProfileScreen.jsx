import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { colors, shadows } from '../../theme/colors';

export default function ProfileScreen({ navigation }) {
  const { currentUser, preferences, updateUserProfile, logout, getBookingsByCustomer } = useApp();
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(currentUser?.name || '');
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone || '');

  const toggleEdit = () => {
    if (!editing) {
      setNameInput(currentUser?.name || '');
      setPhoneInput(currentUser?.phone || '');
    }
    setEditing((prev) => !prev);
  };

  const isDark = preferences?.theme === 'dark';
  const surfaceBg = isDark ? '#0F172A' : colors.background;
  const cardBg = isDark ? '#1E293B' : colors.white;
  const titleColor = isDark ? '#F8FAFC' : colors.neutral900;
  const subColor = isDark ? '#94A3B8' : colors.neutral500;
  const borderColor = isDark ? '#334155' : colors.neutral100;

  const bookings = getBookingsByCustomer(currentUser.id);
  const activeCount = bookings.filter((b) =>
    ['sedang_dititipkan', 'dikonfirmasi', 'menunggu_konfirmasi', 'pembayaran_berhasil'].includes(b.status)
  ).length;
  const doneCount = bookings.filter((b) => b.status === 'selesai').length;

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) {
      Alert.alert('Validasi', 'Nama pengguna tidak boleh kosong.');
      return;
    }
    await updateUserProfile({ name: nameInput, phone: phoneInput });
    setEditing(false);
    Alert.alert('Tersimpan', 'Profil diperbarui dan langsung sinkron ke Beranda serta Pengaturan.');
  };

  const handleLogout = () => {
    Alert.alert('Keluar', 'Apakah Anda yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: surfaceBg }]}>
      <View style={[styles.topBar, { backgroundColor: cardBg, borderBottomColor: borderColor }]}>
        <Text style={[styles.title, { color: titleColor }]}>Profil Saya</Text>
        <TouchableOpacity
          style={styles.editHeaderBtn}
          onPress={toggleEdit}
          activeOpacity={0.8}
        >
          <Ionicons name={editing ? 'close-outline' : 'create-outline'} size={18} color={colors.primary} />
          <Text style={styles.editHeaderText}>{editing ? 'Batal' : 'Edit Profil'}</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {currentUser.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.name, { color: titleColor }]}>{currentUser.name}</Text>
          <Text style={[styles.email, { color: subColor }]}>{currentUser.email}</Text>
          <View style={styles.roleBadge}>
            <Ionicons name="person-outline" size={12} color={colors.primary} />
            <Text style={styles.roleText}>Customer</Text>
          </View>
        </View>

        {/* Form Edit Profil Cepat (Global State Demo) */}
        {editing && (
          <View style={[styles.editCard, { backgroundColor: cardBg, borderColor }]}>
            <Text style={[styles.editTitle, { color: titleColor }]}>Ubah Data Profil</Text>
            <TextInput
              style={[styles.editInput, { color: titleColor, borderColor, backgroundColor: surfaceBg }]}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Nama Lengkap"
              placeholderTextColor={subColor}
            />
            <TextInput
              style={[styles.editInput, { color: titleColor, borderColor, backgroundColor: surfaceBg }]}
              value={phoneInput}
              onChangeText={setPhoneInput}
              placeholder="Nomor HP"
              keyboardType="phone-pad"
              placeholderTextColor={subColor}
            />
            <TouchableOpacity style={styles.saveProfileBtn} onPress={handleSaveProfile} activeOpacity={0.85}>
              <Text style={styles.saveProfileText}>Simpan Perubahan</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Stats */}
        <View style={[styles.statsRow, { backgroundColor: cardBg }]}>
          <StatItem label="Penitipan Aktif" value={activeCount} color={colors.secondary} subColor={subColor} />
          <StatItem label="Total Selesai" value={doneCount} color={colors.primary} subColor={subColor} />
          <StatItem label="Total Booking" value={bookings.length} color={isDark ? '#E2E8F0' : colors.neutral700} subColor={subColor} />
        </View>

        {/* Info */}
        <View style={[styles.infoCard, { backgroundColor: cardBg }]}>
          <InfoRow icon="person-outline" label="Nama" value={currentUser.name} titleColor={titleColor} subColor={subColor} borderColor={borderColor} />
          <InfoRow icon="mail-outline" label="Email" value={currentUser.email} titleColor={titleColor} subColor={subColor} borderColor={borderColor} />
          <InfoRow icon="call-outline" label="Nomor HP" value={currentUser.phone || '-'} titleColor={titleColor} subColor={subColor} borderColor={borderColor} />
        </View>

        {/* Pengaturan, Global State & Lifecycle (Week 12) */}
        <TouchableOpacity
          style={[styles.sensorMenuCard, { backgroundColor: cardBg }]}
          onPress={() => navigation.navigate('Settings')}
          activeOpacity={0.8}
        >
          <View style={[styles.sensorMenuIcon, { backgroundColor: colors.warningLight }]}>
            <Ionicons name="settings-outline" size={20} color="#B45309" />
          </View>
          <View style={styles.sensorMenuInfo}>
            <Text style={[styles.sensorMenuTitle, { color: titleColor }]}>Pengaturan, State & Lifecycle</Text>
            <Text style={[styles.sensorMenuSub, { color: subColor }]}>Tema ({isDark ? 'Gelap' : 'Terang'}), AsyncStorage & monitor AppState</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.neutral400} />
        </TouchableOpacity>

        {/* Sensor & Perizinan (Week 7) */}
        <TouchableOpacity
          style={[styles.sensorMenuCard, { backgroundColor: cardBg }]}
          onPress={() => navigation.navigate('Permissions')}
          activeOpacity={0.8}
        >
          <View style={styles.sensorMenuIcon}>
            <Ionicons name="hardware-chip-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.sensorMenuInfo}>
            <Text style={[styles.sensorMenuTitle, { color: titleColor }]}>Izin Sensor & Perangkat</Text>
            <Text style={[styles.sensorMenuSub, { color: subColor }]}>Kamera, media penyimpanan, dan izin privasi</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.neutral400} />
        </TouchableOpacity>

        {/* Peta & Lokasi Penitipan (Week 10 LBS) */}
        <TouchableOpacity
          style={[styles.sensorMenuCard, { backgroundColor: cardBg }]}
          onPress={() => navigation.navigate('Location')}
          activeOpacity={0.8}
        >
          <View style={[styles.sensorMenuIcon, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="map-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.sensorMenuInfo}>
            <Text style={[styles.sensorMenuTitle, { color: titleColor }]}>Peta & Lokasi Penitipan (Week 10)</Text>
            <Text style={[styles.sensorMenuSub, { color: subColor }]}>GPS, peta interaktif, reverse geocoding & geofence</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.neutral400} />
        </TouchableOpacity>

        {/* Push Notifikasi (Week 11) */}
        <TouchableOpacity
          style={[styles.sensorMenuCard, { backgroundColor: cardBg }]}
          onPress={() => navigation.navigate('Notification')}
          activeOpacity={0.8}
        >
          <View style={[styles.sensorMenuIcon, { backgroundColor: '#EEF2FF' }]}>
            <Ionicons name="notifications-outline" size={20} color="#4F46E5" />
          </View>
          <View style={styles.sensorMenuInfo}>
            <Text style={[styles.sensorMenuTitle, { color: titleColor }]}>Push Notifikasi & Token (Week 11)</Text>
            <Text style={[styles.sensorMenuSub, { color: subColor }]}>Registrasi push token, kirim via MySQL & deep link</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.neutral400} />
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={styles.logoutText}>Keluar</Text>
        </TouchableOpacity>

        <Text style={styles.version}>NITIPIN v1.0.0 — Prototype</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatItem({ label, value, color, subColor }) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: subColor || colors.neutral500 }]}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value, titleColor, subColor, borderColor }) {
  return (
    <View style={[styles.infoRow, { borderBottomColor: borderColor || colors.neutral100 }]}>
      <Ionicons name={icon} size={15} color={subColor || colors.neutral500} />
      <Text style={[styles.infoLabel, { color: subColor || colors.neutral500 }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: titleColor || colors.neutral900 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral100,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.neutral900 },
  editHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  editHeaderText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  editCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
    gap: 8,
    ...shadows.sm,
  },
  editTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  editInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  saveProfileBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 2,
  },
  saveProfileText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 20, paddingTop: 8 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: colors.white },
  name: { fontSize: 20, fontWeight: '800', color: colors.neutral900 },
  email: { fontSize: 13, color: colors.neutral500, marginTop: 2 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
  },
  roleText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...shadows.sm,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.neutral500, marginTop: 2, textAlign: 'center' },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 4,
    marginBottom: 12,
    ...shadows.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral100,
  },
  infoLabel: { flex: 1, fontSize: 13, color: colors.neutral500 },
  infoValue: { fontSize: 13, fontWeight: '600', color: colors.neutral900 },
  sensorMenuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    ...shadows.sm,
  },
  sensorMenuIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sensorMenuInfo: { flex: 1 },
  sensorMenuTitle: { fontSize: 14, fontWeight: '700', color: colors.neutral900 },
  sensorMenuSub: { fontSize: 11, color: colors.neutral500, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.dangerLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: colors.danger },
  version: { textAlign: 'center', fontSize: 12, color: colors.neutral300 },
});
