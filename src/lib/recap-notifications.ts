import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';

import { monthName } from '@/data/card-types';
import { RECAP_MIN_LOOKS } from '@/data/milestones';
import { useOutfits } from '@/data/outfits';

// Recaps land on the 1st of the month, like an event: once this month has
// enough looks for a recap, a notification is set for 9am on the 1st
// ("Your December recap is ready"). Tapping it opens the recap to post.
// Checked every launch and whenever outfits change, so it's always current.

const RECAP_HOUR = 9;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

async function allowed(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function scheduleRecap(month: string) {
  const id = `recap-${month}`;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  // Drop any older month's recap still waiting; keep this month's as is.
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith('recap-') && n.identifier !== id)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (scheduled.some((n) => n.identifier === id)) return;
  if (!(await allowed())) return;

  const [y, m] = month.split('-').map(Number);
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: `Your ${monthName(month)} recap is ready`,
      body: 'See your most-worn pieces and every look. Post it?',
      data: { url: `/milestone/recap:${month}` },
    },
    // Month m is 1-based, so this is the 1st of the next month.
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(y, m, 1, RECAP_HOUR) },
  });
}

export function useRecapNotifications() {
  const router = useRouter();
  const { data: outfits } = useOutfits();

  useEffect(() => {
    if (!outfits) return;
    const month = monthKey(new Date());
    const looks = outfits.filter((o) => o.wornDate.startsWith(month)).length;
    if (looks >= RECAP_MIN_LOOKS) scheduleRecap(month).catch(() => {});
  }, [outfits]);

  // Tapping the notification opens the recap.
  useEffect(() => {
    const open = (response: Notifications.NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url;
      if (typeof url !== 'string') return;
      // Handled once: don't reopen it on the next launch.
      Notifications.clearLastNotificationResponse();
      router.push(url as Href);
    };
    Notifications.getLastNotificationResponseAsync().then(open);
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [router]);
}
