import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Button } from '@/components/button';
import { FlowTextField } from '@/components/flow-field';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, shadows, spacing } from '@/theme';

const TILE_SIZE = 64;

type SourceSheetProps = {
  visible: boolean;
  // What's being started, e.g. "Log an outfit" / "Add new top" — the title
  // reads "… from..." on the tiles and "… from link" on the link step.
  action: string;
  onClose: () => void;
  onPhotos: () => void;
  onScan: () => void;
  onLink: (url: string) => void;
};

// Where a new photo comes from: the photo library, a link to an image online,
// or the camera. Shown first when starting "Log an Outfit" or "Add New".
export function SourceSheet({ visible, action, onClose, onPhotos, onScan, onLink }: SourceSheetProps) {
  const [linkMode, setLinkMode] = useState(false);
  const [url, setUrl] = useState('');
  // The chosen action runs only after the sheet has fully closed — iOS can't
  // open the camera or photo picker while another modal is still on screen.
  const [pending, setPending] = useState<(() => void) | null>(null);
  const validUrl = /^https?:\/\/\S+$/i.test(url.trim());

  const close = () => {
    setLinkMode(false);
    setUrl('');
    onClose();
  };

  const choose = (action: () => void) => {
    close();
    // Android has no dismiss callback for this modal — run right away there.
    if (Platform.OS === 'ios') setPending(() => action);
    else action();
  };

  const runPending = () => {
    setPending(null);
    pending?.();
  };

  const tiles: { icon: IconName; label: string; onPress: () => void }[] = [
    { icon: 'photo', label: 'Photos', onPress: () => choose(onPhotos) },
    { icon: 'link', label: 'Link', onPress: () => setLinkMode(true) },
    { icon: 'scan', label: 'Scan', onPress: () => choose(onScan) },
  ];

  return (
    <ActionSheet visible={visible} onClose={close} onDismissed={runPending}>
      <View style={styles.body}>
        {linkMode ? (
          <View style={styles.header}>
            <Pressable
              onPress={() => setLinkMode(false)}
              hitSlop={spacing.sm}
              style={styles.back}
              accessibilityLabel="Back">
              <Icon name="chevron" rotation={90} />
            </Pressable>
            <Text variant="label">{action} from link</Text>
          </View>
        ) : (
          <Text variant="label">{action} from...</Text>
        )}
        {linkMode ? (
          <View style={styles.link}>
            <FlowTextField
              icon="link"
              placeholder="Paste an image link"
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
            />
            <Button
              label="Continue"
              size="large"
              disabled={!validUrl}
              onPress={() => {
                const link = url.trim();
                choose(() => onLink(link));
              }}
            />
          </View>
        ) : (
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
        )}
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  // Title stays centered; the back arrow sits on the left edge.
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
    gap: spacing.xl,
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
