import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import BookingCard from '../../components/BookingCard';
import { colors } from '../../theme/colors';

const FILTERS = [
  { key: 'semua', label: 'Semua' },
  { key: 'aktif', label: 'Aktif' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
];

const AKTIF_STATUSES = ['menunggu_konfirmasi', 'dikonfirmasi', 'menunggu_pembayaran', 'pembayaran_berhasil', 'sedang_dititipkan'];
const PAGE_SIZE = 10;

export default function HistoryScreen({ navigation }) {
  const { currentUser, getBookingsByCustomer } = useApp();
  const [filter, setFilter] = useState('semua');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const allBookings = useMemo(
    () => getBookingsByCustomer(currentUser.id),
    [getBookingsByCustomer, currentUser.id]
  );

  const filtered = useMemo(
    () =>
      allBookings.filter((b) => {
        if (filter === 'semua') return true;
        if (filter === 'aktif') return AKTIF_STATUSES.includes(b.status);
        if (filter === 'selesai') return b.status === 'selesai';
        if (filter === 'dibatalkan') return ['dibatalkan', 'ditolak'].includes(b.status);
        return true;
      }),
    [allBookings, filter]
  );

  const paginatedBookings = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const handleSelectFilter = useCallback((key) => {
    setFilter(key);
    setVisibleCount(PAGE_SIZE);
  }, []);

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) => (prev < filtered.length ? prev + PAGE_SIZE : prev));
  }, [filtered.length]);

  const keyExtractor = useCallback((item) => item.id, []);

  const renderItem = useCallback(
    ({ item }) => (
      <BookingCard
        booking={item}
        onPress={() => navigation.navigate('BookingDetail', { bookingId: item.id })}
      />
    ),
    [navigation]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Riwayat Penitipan</Text>
        <Text style={styles.count}>{allBookings.length} booking</Text>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar} contentContainerStyle={styles.filterContent}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => handleSelectFilter(f.key)}
          >
            <Text style={[styles.filterLabel, filter === f.key && styles.filterLabelActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={paginatedBookings}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={44} color={colors.neutral300} />
            <Text style={styles.emptyText}>Tidak ada riwayat</Text>
          </View>
        }
        ListFooterComponent={
          paginatedBookings.length < filtered.length ? (
            <TouchableOpacity style={styles.loadMoreBtn} onPress={handleLoadMore} activeOpacity={0.8}>
              <Text style={styles.loadMoreText}>
                Muat Lebih Banyak ({paginatedBookings.length}/{filtered.length})
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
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
  count: { fontSize: 13, color: colors.neutral500 },
  filterBar: { backgroundColor: colors.white, maxHeight: 52 },
  filterContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.neutral100,
  },
  filterTabActive: { backgroundColor: colors.primary },
  filterLabel: { fontSize: 13, fontWeight: '600', color: colors.neutral500 },
  filterLabelActive: { color: colors.white },
  list: { padding: 16, paddingBottom: 60 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: 14, color: colors.neutral500, marginTop: 12 },
  loadMoreBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
  },
  loadMoreText: { fontSize: 12, fontWeight: '700', color: colors.primary },
});
