import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import CustomerNavigator from './CustomerNavigator';
import PengelolaNavigator from './PengelolaNavigator';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { currentUser, isHydrated } = useApp();

  // Tampilkan layar hydration singkat saat AsyncStorage memulihkan state tersimpan
  if (!isHydrated) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingTitle}>NITIPIN</Text>
        <Text style={styles.loadingSub}>Memulihkan sesi & preferensi tersimpan...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!currentUser ? (
          // ── AUTH STACK ─────────────────────────────────────
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : currentUser.role === 'pengelola' ? (
          // ── PENGELOLA APP ──────────────────────────────────
          <Stack.Screen name="PengelolaApp" component={PengelolaNavigator} />
        ) : (
          // ── CUSTOMER APP ───────────────────────────────────
          <Stack.Screen name="CustomerApp" component={CustomerNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
  loadingTitle: {
    marginTop: 14,
    fontSize: 20,
    fontWeight: '800',
    color: colors.neutral900,
    letterSpacing: 1.5,
  },
  loadingSub: {
    marginTop: 6,
    fontSize: 13,
    color: colors.neutral500,
  },
});
