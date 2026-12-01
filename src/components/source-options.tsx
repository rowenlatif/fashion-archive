import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { FlowTextField } from '@/components/flow-field';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

const TILE_SIZE = 64;

export type OptionTile = { icon: IconName; label: string; onPress: () => void };

// Row(s) of square icon tiles with a label beneath — used for photo sources
// (Photos / Link / Scan) and for picking a category.
export function OptionTiles({ tiles }: { tiles: OptionTile[] }) {
  return (
    <View style={styles.tiles}>
      {tiles.map((tile) => (
        <Pressable key={tile.label} style={styles.option} onPress={tile.onPress}>
          <View style={styles.tile}>
            <Icon name={tile.icon} size={20} />
          </View>
          <Text variant="label">{tile.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// Centered sheet title, with an optional back arrow on the left edge.
export function SheetTitle({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <View style={styles.header}>
      {onBack && (
        <Pressable onPress={onBack} hitSlop={spacing.sm} style={styles.back} accessibilityLabel="Back">
          <Icon name="chevron" rotation={90} />
        </Pressable>
      )}
      <Text variant="label">{title}</Text>
    </View>
  );
}

type SourceOptionsProps = {
  // What's being started, e.g. "Log an outfit" / "Add new top" — the title
  // reads "… from..." on the tiles and "… from link" on the link step.
  action: string;
  onPhotos: () => void;
  onScan: () => void;
  onLink: (url: string) => void;
  // Back arrow on the tiles step (e.g. back to the + menu).
  onBack?: () => void;
  // Adds a fourth "Freeform" tile (logging only): skip the photo and build a
  // collage on a blank canvas.
  onFreeform?: () => void;
};

// Where a new photo comes from: the photo library, a link to an image online,
// or the camera. Sheet content only — the caller supplies the sheet.
export function SourceOptions({ action, onPhotos, onScan, onLink, onBack, onFreeform }: SourceOptionsProps) {
  const [linkMode, setLinkMode] = useState(false);
  const [url, setUrl] = useState('');
  const validUrl = /^https?:\/\/\S+$/i.test(url.trim());

  if (linkMode) {
    return (
      <View style={styles.body}>
        <SheetTitle title={`${action} from link`} onBack={() => setLinkMode(false)} />
        <View style={styles.link}>
          <FlowTextField
            icon="link"
            placeholder="Paste an image link"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
          />
          <Button label="Continue" size="large" disabled={!validUrl} onPress={() => onLink(url.trim())} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.body}>
      <SheetTitle title={`${action} from...`} onBack={onBack} />
      <OptionTiles
        tiles={[
          { icon: 'photo', label: 'Photos', onPress: onPhotos },
          { icon: 'link', label: 'Link', onPress: () => setLinkMode(true) },
          { icon: 'scan', label: 'Scan', onPress: onScan },
          ...(onFreeform ? [{ icon: 'freeform' as const, label: 'Freeform', onPress: onFreeform }] : []),
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  header: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    left: 0,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    // Fits four 64pt tiles on one row inside a sheet.
    columnGap: spacing.lg,
    rowGap: spacing.lg,
  },
  option: {
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button.white90,
    ...shadows.button,
  },
  link: {
    alignSelf: 'stretch',
    gap: spacing.lg,
  },
});
