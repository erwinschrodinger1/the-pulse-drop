import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'react-native';

import { palette } from '@/constants/theme';

const tabs = [
  { name: 'index', title: 'tabs.home', icon: 'home-outline' },
  { name: 'requests', title: 'tabs.requests', icon: 'water-outline' },
  { name: 'events', title: 'tabs.events', icon: 'calendar-outline' },
  { name: 'profile', title: 'tabs.profile', icon: 'person-outline' },
] as const;

export default function TabsLayout() {
  const { t } = useTranslation();
  const c = palette[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line },
        tabBarLabelStyle: { fontFamily: 'Mukta_600SemiBold', fontSize: 12 },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.title),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={tab.icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
