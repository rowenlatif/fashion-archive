import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { FlowHeader } from '@/components/flow-header';
import { Icon, type IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { suggestCities } from '@/data/cities';
import { BIO_MAX, CITY_MAX, FIRST_NAME_MAX, HANDLE_PATTERN, useMyProfile, useUpdateProfile } from '@/data/profiles';
import { useGoBack } from '@/hooks/use-go-back';
import { useImagePicker } from '@/hooks/use-image-picker';
import { errorMessage } from '@/lib/error-message';
import { colors, spacing, typography } from '@/theme';

const AVATAR = 88;
const BLUR_HIDE_MS = 150;
const CTA_SPACE = 52 + spacing.lg * 2;

// Edit profile: picture, first name, @handle, city, bio.
export default function EditProfileScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { data: profile } = useMyProfile();
  const update = useUpdateProfile();
  const { pickFromLibrary } = useImagePicker();

  const [firstName, setFirstName] = useState('');
  const [handle, setHandle] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  // Fill the form once the profile arrives.
  const loaded = useRef(false);
  useEffect(() => {
    if (!profile || loaded.current) return;
    loaded.current = true;
    setFirstName(profile.firstName ?? '');
    setHandle(profile.handle);
    setCity(profile.city ?? '');
    setBio(profile.bio ?? '');
  }, [profile]);

  const handleValid = HANDLE_PATTERN.test(handle.trim().toLowerCase());

  const pickAvatar = async () => {
    const picked = await pickFromLibrary({ square: true });
    if (picked) setAvatarUri(picked.uri);
  };

  const save = async () => {
    setError(null);
    try {
      await update.mutateAsync({ handle, firstName, city, bio, avatarUri });
      goBack();
    } catch (e) {
      setError(errorMessage(e, 'Couldn’t save your profile.'));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <FlowHeader title="Edit Profile" onBack={goBack} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + CTA_SPACE + spacing.xl }]}>
        <Pressable style={styles.avatar} onPress={pickAvatar} accessibilityLabel="Change profile picture">
          <Avatar profile={profile} uri={avatarUri} size={AVATAR} />
          <Text variant="label">Change picture</Text>
        </Pressable>

        <Field label="First name" value={firstName} onChangeText={setFirstName} maxLength={FIRST_NAME_MAX} />
        <Field
          label="Handle"
          prefix="@"
          value={handle}
          onChangeText={(t) => setHandle(t.toLowerCase().replace(/\s/g, ''))}
          maxLength={30}
          autoCapitalize="none"
          hint={handleValid ? undefined : 'Letters, numbers, dots and underscores, 2 to 30 long.'}
        />
        <Field
          label="City"
          icon="location"
          value={city}
          onChangeText={setCity}
          maxLength={CITY_MAX}
          placeholder="New York"
          suggest={suggestCities}
        />
        <Field
          label="Bio"
          value={bio}
          onChangeText={setBio}
          maxLength={BIO_MAX}
          multiline
          placeholder="A line about your style"
          hint={`${bio.length}/${BIO_MAX}`}
        />
        {error && (
          <Text variant="label" color="red">
            {error}
          </Text>
        )}
      </ScrollView>
      <View style={[styles.cta, { bottom: insets.bottom + spacing.lg }]}>
        <Button
          label={update.isPending ? 'Saving…' : 'Save'}
          size="large"
          onPress={save}
          disabled={!handleValid || update.isPending}
        />
      </View>
    </SafeAreaView>
  );
}

type FieldProps = {
  label: string;
  // Shown at the start of the input.
  icon?: IconName;
  // Autofill: matches drop down under the field as you type (like Brand).
  suggest?: (query: string) => string[];
  value: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  prefix?: string;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences';
};

function Field({ label, icon, suggest, prefix, hint, multiline, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const suggestions = focused && suggest ? suggest(input.value) : [];
  return (
    <View style={styles.field}>
      <Text variant="mono" color="gray">
        {label}
      </Text>
      <View style={styles.inputRow}>
        {icon && (
          <View style={styles.inputIcon}>
            <Icon name={icon} />
          </View>
        )}
        {prefix && <Text variant="label">{prefix}</Text>}
        <TextInput
          {...input}
          multiline={multiline}
          onFocus={() => setFocused(true)}
          // Brief delay so a tap on a suggestion lands before the list hides.
          onBlur={() => setTimeout(() => setFocused(false), BLUR_HIDE_MS)}
          placeholderTextColor={colors.text.gray}
          style={[styles.input, multiline && styles.multiline]}
        />
      </View>
      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestions.map((option) => (
            <Pressable
              key={option}
              style={styles.suggestion}
              onPress={() => {
                input.onChangeText(option);
                setFocused(false);
              }}>
              <Text variant="label">{option}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {hint && (
        <Text variant="mono" color="gray">
          {hint}
        </Text>
      )}
    </View>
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
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
  },
  avatar: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  field: {
    gap: spacing.xs,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke.gray200,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  suggestions: {
    paddingTop: spacing.xs,
  },
  suggestion: {
    paddingVertical: spacing.sm,
  },
  input: {
    ...typography.satoshiLabel,
    flex: 1,
    paddingVertical: spacing.sm,
    color: colors.text.black,
  },
  multiline: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  cta: {
    position: 'absolute',
    left: spacing.gutter,
    right: spacing.gutter,
  },
});
