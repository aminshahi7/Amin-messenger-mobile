import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter, ScrollView, StyleSheet, View } from 'react-native';

import { ActionButton, AppText, Avatar, Card, Field, LoadingState, Notice, ScreenTitle } from '@/components/messenger-ui';
import ProfilePicturePicker from '@/components/profile-picture-picker';
import { useAppTheme } from '@/context/theme-context';
import { apiFetch, createMultipartForm, responseError } from '@/lib/api';
import type { Profile } from '@/types/messenger';

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savedProfile, setSavedProfile] = useState<Profile | null>(null);
  const [picture, setPicture] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await apiFetch('/dashboard');
        if (!response.ok) throw new Error(await responseError(response, 'Could not load your profile'));
        const data = (await response.json()) as Profile;
        if (active) {
          setProfile(data);
          setSavedProfile(data);
        }
      } catch (loadError) {
        if (active) setFeedback({ error: true, message: loadError instanceof Error ? loadError.message : 'Could not load your profile.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const hasChanges = useMemo(() => {
    if (!profile || !savedProfile) return false;
    return Boolean(picture)
      || profile.username !== savedProfile.username
      || profile.firstName !== savedProfile.firstName
      || profile.lastName !== savedProfile.lastName
      || profile.email !== savedProfile.email;
  }, [picture, profile, savedProfile]);

  const updateField = (field: keyof Omit<Profile, 'profilePictureUrl'>, value: string) => {
    setProfile((current) => current ? { ...current, [field]: value } : current);
    setFeedback(null);
  };

  const discardChanges = () => {
    setProfile(savedProfile);
    setPicture(null);
    setFeedback(null);
  };

  const save = async () => {
    if (!profile || !hasChanges || saving) return;
    setSaving(true);
    setFeedback(null);
    const form = createMultipartForm('profile', {
      username: profile.username,
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
    }, picture ? {
      uri: picture.uri,
      name: picture.fileName || 'profile-picture.jpg',
      type: picture.mimeType || 'image/jpeg',
    } : null);

    try {
      const response = await apiFetch('/dashboard/profile', { method: 'PUT', body: form });
      if (!response.ok) throw new Error(await responseError(response, 'Could not save your profile'));
      const updatedProfile = (await response.json()) as Profile;
      setProfile(updatedProfile);
      setSavedProfile(updatedProfile);
      setPicture(null);
      DeviceEventEmitter.emit('amin-messenger:profile-updated');
      setFeedback({ error: false, message: 'Your profile has been updated.' });
    } catch (saveError) {
      setFeedback({ error: true, message: saveError instanceof Error ? saveError.message : 'Could not save your profile.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading your profile…" />;
  if (!profile) {
    return <View style={styles.errorScreen}>{feedback ? <Notice error>{feedback.message}</Notice> : null}</View>;
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ScreenTitle eyebrow="Account" title="Your profile" detail="Manage your personal details and profile picture." />
      {feedback ? <Notice error={feedback.error}>{feedback.message}</Notice> : null}
      <Card style={styles.profileCard}>
        <View style={[styles.banner, { backgroundColor: colors.text }]}>
          <Avatar name={`${profile.firstName} ${profile.lastName}`} uri={picture?.uri ?? profile.profilePictureUrl} size={62} />
          <View style={styles.bannerText}>
            <AppText style={styles.name} bold>{profile.firstName} {profile.lastName}</AppText>
            <AppText style={styles.username}>@{profile.username}</AppText>
          </View>
        </View>
        <View style={styles.form}>
          <View style={styles.section}>
            <AppText bold style={styles.sectionTitle}>Personal details</AppText>
            <AppText muted style={styles.helper}>Update the information associated with your account.</AppText>
          </View>
          <Field label="First name" value={profile.firstName} onChangeText={(value) => updateField('firstName', value)} maxLength={100} autoComplete="given-name" />
          <Field label="Last name" value={profile.lastName} onChangeText={(value) => updateField('lastName', value)} maxLength={100} autoComplete="family-name" />
          <Field label="Username" value={profile.username} onChangeText={(value) => updateField('username', value)} maxLength={100} autoCapitalize="none" autoComplete="username" />
          <Field label="Email address" value={profile.email} onChangeText={(value) => updateField('email', value)} maxLength={254} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <AppText muted style={styles.helper}>You will stay signed in after changing your email.</AppText>
          <View style={styles.section}>
            <AppText bold style={styles.sectionTitle}>Profile picture</AppText>
            <AppText muted style={styles.helper}>Choose a new image and apply a square crop before saving.</AppText>
          </View>
          <ProfilePicturePicker value={picture} onChange={setPicture} />
          <AppText muted style={styles.helper}>JPEG, PNG, or WebP, up to 5 MB.</AppText>
          <View style={styles.buttons}>
            <ActionButton title="Discard changes" onPress={discardChanges} secondary disabled={!hasChanges || saving} style={styles.button} />
            <ActionButton title="Save changes" onPress={() => void save()} loading={saving} disabled={!hasChanges} style={styles.button} />
          </View>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 28, gap: 14 },
  profileCard: { padding: 0, overflow: 'hidden' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 22 },
  bannerText: { flex: 1 },
  name: { color: '#ffffff', fontSize: 18 },
  username: { color: '#bfdbfe', fontSize: 13, marginTop: 4 },
  form: { padding: 18, gap: 16 },
  section: { gap: 4, marginTop: 2 },
  sectionTitle: { fontSize: 17 },
  helper: { fontSize: 13, lineHeight: 19 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 4 },
  button: { flex: 1 },
  errorScreen: { flex: 1, padding: 20 },
});
