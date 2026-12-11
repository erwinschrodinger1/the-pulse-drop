import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { palette } from '@/constants/theme';

const tabs = [
  { name: 'index', title: 'tabs.home', icon: 'home-outline' },
  { name: 'requests', title: 'tabs.requests', icon: 'water-outline' },
  { name: 'events', title: 'tabs.events', icon: 'calendar-outline' },
  { name: 'donations', title: 'tabs.donations', icon: 'heart-outline' },
  { name: 'profile', title: 'tabs.profile', icon: 'person-outline' },
] as const;

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.line },
        tabBarLabelStyle: { fontFamily: 'Mukta_600SemiBold', fontSize: 13 },
        sceneStyle: { backgroundColor: palette.bg },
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
