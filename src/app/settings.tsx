import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBlur } from '@/components/bottom-blur';
import { ActionSheet } from '@/components/action-sheet';
import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { EVERYWHERE, useEventsCity, useSetEventsCity } from '@/data/event-prefs';
import { useEvents } from '@/data/events';
import { useMyProfile } from '@/data/profiles';
import { VISIBILITY_LABELS } from '@/data/visibility';
import { useGoBack } from '@/hooks/use-go-back';
import { queryClient } from '@/lib/query-client';
import { supabase } from '@/lib/supabase';
import { colors, spacing } from '@/theme';

const FASHION_CITIES = ['New York', 'Los Angeles', 'London', 'Paris', 'Milan', 'Tokyo', 'Copenhagen', 'Seoul'];

// Settings (gear on your profile). Rows marked "soon" are placeholders.
export default function SettingsScreen() {
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { data: me } = useMyProfile();
  const { data: savedCity } = useEventsCity();
  const setEventsCity = useSetEventsCity();
  const { data: events = [] } = useEvents();
  const [choosingCity, setChoosingCity] = useState(false);
  const [privateAccount, setPrivateAccount] = useState(false);

  const eventsCity = savedCity ?? me?.city ?? EVERYWHERE;
  // Your city, cities with events, then the usual fashion capitals.
  const cityOptions = [
    ...new Set([me?.city, ...events.map((e) => e.city), ...FASHION_CITIES].filter((c): c is string => !!c)),
    EVERYWHERE,
  ];

  const soon = () => Alert.alert('Coming soon');

  const signOut = () =>
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          queryClient.clear();
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Settings" onBack={goBack} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxxl }]}>
        <Section title="Account">
          <Row icon="profile" label="Edit profile" onPress={() => router.push('/profile/edit')} />
          <Row icon="link" label="Email" detail="Change" onPress={soon} />
          <Row icon="edit" label="Password" onPress={soon} />
        </Section>

        <Section title="Privacy">
          <Row
            icon="eye"
            label="Private account"
            accessory={<Switch value={privateAccount} onValueChange={setPrivateAccount} />}
          />
          <Row icon="hanger" label="New closet pieces" detail={VISIBILITY_LABELS.private} onPress={soon} />
          <Row icon="close" label="Blocked accounts" onPress={soon} />
        </Section>

        <Section title="Events">
          <Row icon="location" label="Events city" detail={eventsCity} onPress={() => setChoosingCity(true)} />
          <Row icon="ticket" label="RSVP reminders" detail="Day before" onPress={soon} />
        </Section>

        <Section title="Notifications">
          <Row
            icon="bell"
            label="Push notifications"
            detail="In iPhone Settings"
            onPress={() => Linking.openSettings()}
          />
          <Row icon="events" label="Monthly recaps" detail="On the 1st" onPress={soon} />
        </Section>

        <Section title="Preferences">
          <Row icon="price" label="Currency" detail="USD" onPress={soon} />
          <Row icon="grid" label="Default Library view" detail="Grid" onPress={soon} />
        </Section>

        <Section title="Support">
          <Row icon="info" label="Help" onPress={soon} />
          <Row icon="comment" label="Send feedback" onPress={soon} />
          <Row icon="info" label="Terms" onPress={soon} />
          <Row icon="info" label="Privacy policy" onPress={soon} />
          <Row icon="info" label="Version" detail={Constants.expoConfig?.version ?? '—'} />
        </Section>

        <View style={styles.section}>
          <Row icon="close" label="Sign out" destructive onPress={signOut} />
          <Row icon="trash" label="Delete account" destructive onPress={soon} />
        </View>
      </ScrollView>

      <ActionSheet visible={choosingCity} onClose={() => setChoosingCity(false)} title="Events city">
        <ScrollView style={styles.cityList}>
          {cityOptions.map((city) => (
            <Pressable
              key={city}
              style={styles.cityOption}
              onPress={async () => {
                await setEventsCity(city);
                setChoosingCity(false);
              }}>
              <Text variant="label">{city}</Text>
              {city === eventsCity && <Icon name="check" />}
            </Pressable>
          ))}
        </ScrollView>
        <BottomBlur />
      </ActionSheet>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="mono" color="gray">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({
  icon,
  label,
  detail,
  accessory,
  destructive = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  accessory?: ReactNode;
  destructive?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      <View style={styles.rowIcon}>
        <Icon name={icon} color={destructive ? 'red' : 'black'} />
      </View>
      <Text variant="label" color={destructive ? 'red' : undefined} style={styles.rowLabel}>
        {label}
      </Text>
      {detail && (
        <Text variant="mono" color="gray">
          {detail}
        </Text>
      )}
      {accessory}
      {onPress && !destructive && <Icon name="chevron" rotation={270} color="gray" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  header: {
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  content: {
    gap: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  section: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  rowIcon: {
    width: 16,
    alignItems: 'center',
  },
  rowLabel: {
    flex: 1,
  },
  cityList: {
    maxHeight: 360,
  },
  cityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
});
