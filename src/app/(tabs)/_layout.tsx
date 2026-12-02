import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { GlassTabBar, TabBarButton } from '@/components/glass-tab-bar';
import { useRecapNotifications } from '@/lib/recap-notifications';

export default function TabsLayout() {
  useRecapNotifications();
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <GlassTabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabBarButton icon="hanger" label="Library" />
          </TabTrigger>
          <TabTrigger name="feed" href="/feed" asChild>
            <TabBarButton icon="feed" label="Feed" />
          </TabTrigger>
          <TabTrigger name="search" href="/search" asChild>
            <TabBarButton icon="search" label="Search" />
          </TabTrigger>
          <TabTrigger name="events" href="/events" asChild>
            <TabBarButton icon="ticket" label="Events" />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabBarButton icon="profile" label="Profile" />
          </TabTrigger>
        </GlassTabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
});
