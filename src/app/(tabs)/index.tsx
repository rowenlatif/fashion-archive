import type { ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { BottomBlur } from '@/components/bottom-blur';
import { CalendarView } from '@/components/calendar-view';
import { Fab } from '@/components/fab';
import { FabMenu } from '@/components/fab-menu';
import { useTabBarInset } from '@/components/glass-tab-bar';
import { MostWornCard } from '@/components/most-worn-card';
import { OutfitGrid } from '@/components/outfit-grid';
import { SourceSheet } from '@/components/source-sheet';
import type { ViewToggleValue } from '@/components/view-toggle';
import { useMostWornItems, useOutfits } from '@/data/outfits';
import { useImagePicker } from '@/hooks/use-image-picker';
import { colors, spacing } from '@/theme';

const MONTH_NAMES = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

type MonthDay = { date: number; image?: ImageSource; outfitId?: string } | null;

export default function HomeScreen() {
  const [view, setView] = useState<ViewToggleValue>('grid');
  const [menuOpen, setMenuOpen] = useState(false);
  // "Log an Outfit" first asks where the photo comes from. The sheet opens only
  // once the + menu has fully closed (two modals can't overlap on iOS).
  const [sourcePending, setSourcePending] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const { takePhoto } = useImagePicker();
  // Space taken by the floating glass tab bar (includes the home indicator).
  const tabBarInset = useTabBarInset();
  const router = useRouter();
  const { data: outfits = [] } = useOutfits();

  const [viewedMonth, setViewedMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const year = viewedMonth.getFullYear();
  const monthIndex = viewedMonth.getMonth();
  const monthLabel = `${MONTH_NAMES[monthIndex]} ${year}`;
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  const outfitsByDate = new Map(outfits.map((outfit) => [outfit.wornDate, outfit]));
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingBlanks = new Date(year, monthIndex, 1).getDay();

  const monthDays: MonthDay[] = Array.from({ length: leadingBlanks }, () => null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${monthPrefix}-${String(d).padStart(2, '0')}`;
    const outfit = outfitsByDate.get(iso);
    monthDays.push({ date: d, image: outfit ? { uri: outfit.photoUrl } : undefined, outfitId: outfit?.id });
  }
  const trailingBlanks = (7 - (monthDays.length % 7)) % 7;
  for (let i = 0; i < trailingBlanks; i++) monthDays.push(null);

  const currentMonthOutfits = outfits.filter((outfit) => outfit.wornDate.startsWith(monthPrefix));
  const mostWorn = useMostWornItems(currentMonthOutfits);

  const outfitPhotos: ImageSource[] = outfits.map((outfit) => ({ uri: outfit.photoUrl }));
  const openGridOutfit = (index: number) => {
    const outfit = outfits[index];
    if (outfit) router.push(`/outfit/${outfit.id}`);
  };
  const openCalendarDay = (index: number) => {
    const outfitId = monthDays[index]?.outfitId;
    if (outfitId) router.push(`/outfit/${outfitId}`);
  };
  const goToPrevMonth = () => setViewedMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  const goToNextMonth = () => setViewedMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarInset + spacing.xxxl }]}>
        <AppHeader value={view} onChange={setView} />
        {view === 'grid' ? (
          <View style={styles.gridWrap}>
            <OutfitGrid images={outfitPhotos} onPressImage={openGridOutfit} />
          </View>
        ) : (
          <View style={styles.calendarWrap}>
            <CalendarView
              month={monthLabel}
              days={monthDays}
              onPrevMonth={goToPrevMonth}
              onNextMonth={goToNextMonth}
              onPressDay={openCalendarDay}
            />
            <View>
              {mostWorn.map((item, i) => (
                <MostWornCard
                  key={i}
                  image={item.image}
                  title={item.title}
                  subtitle={item.subtitle}
                  showRule={i > 0}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      <BottomBlur />
      <View style={[styles.fabWrap, { bottom: tabBarInset + spacing.lg }]}>
        <Fab onPress={() => setMenuOpen(true)} />
      </View>
      <FabMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onLogOutfit={() => setSourcePending(true)}
        onCatalogItem={() => router.push('/catalog-item')}
        onDismissed={() => {
          if (sourcePending) {
            setSourcePending(false);
            setSourceOpen(true);
          }
        }}
      />
      <SourceSheet
        visible={sourceOpen}
        action="Log an outfit"
        onClose={() => setSourceOpen(false)}
        onPhotos={() => router.push('/log-outfit')}
        onScan={async () => {
          const photo = await takePhoto();
          if (photo) {
            router.push({
              pathname: '/log-outfit',
              params: { source: 'camera', uri: photo.uri, width: String(photo.width) },
            });
          }
        }}
        onLink={(url) => router.push({ pathname: '/log-outfit', params: { source: 'link', uri: url } })}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.white,
  },
  content: {
    paddingTop: spacing.md,
  },
  gridWrap: {
    marginTop: spacing.sectionGap,
    paddingHorizontal: spacing.xxl,
  },
  calendarWrap: {
    marginTop: spacing.tight,
    gap: spacing.tight,
  },
  fabWrap: {
    position: 'absolute',
    right: spacing.xxl,
  },
});
