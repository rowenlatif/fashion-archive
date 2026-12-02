import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { BOARD_TITLE_MAX, useAddToBoard, useBoards, useCreateBoard, type EntryTarget } from '@/data/boards';
import { useSession } from '@/hooks/use-session';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing, typography } from '@/theme';

const COVER = 40;

// "Save to board…": your boards (and ones you collaborate on), or a new one.
export function SaveToBoardSheet({ target, onClose }: { target: EntryTarget | null; onClose: () => void }) {
  const { session } = useSession();
  const { data: boards = [] } = useBoards(session?.user.id);
  const addToBoard = useAddToBoard();
  const createBoard = useCreateBoard();
  const [newTitle, setNewTitle] = useState('');

  const save = async (boardId?: string) => {
    if (!target) return;
    try {
      const id = boardId ?? (await createBoard.mutateAsync({ title: newTitle }));
      await addToBoard.mutateAsync({ boardId: id, target });
      setNewTitle('');
      onClose();
    } catch (e) {
      Alert.alert('Couldn’t save', errorMessage(e, 'Please try again.'));
    }
  };

  return (
    <ActionSheet visible={target !== null} onClose={onClose} title="Save to lookbook">
      {boards.map((board) => (
        <Pressable key={board.id} style={styles.row} onPress={() => save(board.id)}>
          <View style={styles.cover}>{board.kind === 'saved' ? <Icon name="bookmark" /> : null}</View>
          <View style={styles.rowText}>
            <Text variant="label">{board.title}</Text>
            <Text variant="caption">
              {board.count === 1 ? '1 saved' : `${board.count} saved`}
              {board.collaborating ? '   shared with you' : ''}
            </Text>
          </View>
        </Pressable>
      ))}
      <View style={styles.row}>
        <View style={styles.cover}>
          <Icon name="plus" />
        </View>
        <TextInput
          value={newTitle}
          onChangeText={setNewTitle}
          placeholder="New lookbook"
          placeholderTextColor={colors.text.gray}
          maxLength={BOARD_TITLE_MAX}
          returnKeyType="done"
          onSubmitEditing={() => newTitle.trim() && save()}
          style={styles.input}
        />
        {newTitle.trim().length > 0 && (
          <Text variant="labelBold" onPress={() => save()}>
            Create
          </Text>
        )}
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cover: {
    width: COVER,
    height: COVER,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.gray50,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  input: {
    ...typography.satoshiLabel,
    flex: 1,
  },
});
