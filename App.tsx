import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import { WorkoutScreen } from './src/screens/WorkoutScreen';
import { NotebookScreen } from './src/screens/NotebookScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type TabKey = 'workout' | 'notebook' | 'library' | 'settings';

const TABS: {
  key: TabKey;
  label: string;
  family: 'mci' | 'ion';
  icon: string;
  activeIcon: string;
}[] = [
  { key: 'workout', label: 'Training', family: 'mci', icon: 'dumbbell', activeIcon: 'dumbbell' },
  { key: 'notebook', label: 'Notizbuch', family: 'ion', icon: 'book-outline', activeIcon: 'book' },
  { key: 'library', label: 'Filter', family: 'ion', icon: 'funnel-outline', activeIcon: 'funnel' },
  { key: 'settings', label: 'Settings', family: 'ion', icon: 'settings-outline', activeIcon: 'settings' },
];

function MainShell() {
  const { isReady, colors, state } = useApp();
  const [activeTab, setActiveTab] = useState<TabKey>('workout');

  if (!isReady) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Gym Randomizer wird geladen…
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top', 'left', 'right']}>
      <StatusBar style={state.theme.mode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.content}>
        {activeTab === 'workout' && <WorkoutScreen />}
        {activeTab === 'notebook' && <NotebookScreen />}
        {activeTab === 'library' && <LibraryScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </View>

      <SafeAreaView
        style={[
          styles.tabBarSafe,
          { backgroundColor: colors.headerBg, borderTopColor: colors.border },
        ]}
        edges={['bottom']}
      >
        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            const iconColor = active ? colors.accent : colors.textMuted;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.topIndicator,
                    { backgroundColor: active ? colors.accent : 'transparent' },
                  ]}
                />
                {tab.family === 'mci' ? (
                  <MaterialCommunityIcons
                    name={(active ? tab.activeIcon : tab.icon) as any}
                    size={21}
                    color={iconColor}
                  />
                ) : (
                  <Ionicons
                    name={(active ? tab.activeIcon : tab.icon) as any}
                    size={21}
                    color={iconColor}
                  />
                )}
                <Text
                  style={[
                    styles.tabLabel,
                    { color: iconColor },
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 520 : undefined,
    alignSelf: 'center',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabBarSafe: {
    borderTopWidth: 1,
  },
  tabBar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 520 : undefined,
    alignSelf: 'center',
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 9,
    gap: 4,
    position: 'relative',
  },
  topIndicator: {
    position: 'absolute',
    top: -1,
    width: 44,
    height: 2.5,
    borderRadius: 2,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
