import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'English Pocket', tabBarLabel: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="learn" options={{ title: 'Daily Learning', tabBarLabel: 'Learn', tabBarIcon: tabIcon('albums') }} />
      <Tabs.Screen name="words" options={{ title: 'Vocabulary', tabBarLabel: 'Words', tabBarIcon: tabIcon('book') }} />
      <Tabs.Screen name="quiz" options={{ title: 'Quiz', tabBarIcon: tabIcon('help-circle') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
