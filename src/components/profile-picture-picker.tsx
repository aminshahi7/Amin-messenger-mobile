import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';

import { ActionButton, AppText } from '@/components/messenger-ui';
import { useAppTheme } from '@/context/theme-context';

type Props = {
  value: ImagePicker.ImagePickerAsset | null;
  onChange: (asset: ImagePicker.ImagePickerAsset | null) => void;
};

export default function ProfilePicturePicker({ value, onChange }: Props) {
  const { colors } = useAppTheme();
  const [isOpening, setIsOpening] = useState(false);

  const choosePicture = async () => {
    if (isOpening) return;
    setIsOpening(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo access to choose a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });
      if (result.canceled) return;

      const selected = result.assets[0];
      if (selected.fileSize !== undefined && selected.fileSize > 5 * 1024 * 1024) {
        Alert.alert('Image is too large', 'Choose an image no larger than 5 MB.');
        return;
      }
      if (selected.mimeType && !['image/jpeg', 'image/png', 'image/webp'].includes(selected.mimeType)) {
        Alert.alert('Unsupported image', 'Choose a JPEG, PNG, or WebP image.');
        return;
      }
      onChange(selected);
    } catch (error) {
      console.error('Could not open the profile picture picker:', error);
      Alert.alert('Could not open photos', 'Please try selecting your image again.');
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <View style={[styles.container, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
      <AppText bold>Profile picture (optional)</AppText>
      <AppText muted style={styles.help}>Choose an image and crop it to a square.</AppText>
      {value ? (
        <Image source={{ uri: value.uri }} style={styles.preview} />
      ) : (
        <View style={[styles.preview, styles.placeholder, { backgroundColor: colors.messageOwn }]}>
          <AppText muted>No picture selected</AppText>
        </View>
      )}
      <ActionButton title={value ? 'Choose a different picture' : 'Choose picture'} onPress={() => void choosePicture()} loading={isOpening} />
      {value ? (
        <Pressable accessibilityRole="button" onPress={() => onChange(null)} style={styles.remove}>
          <AppText muted>Remove selected picture</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10, padding: 14, borderRadius: 16, borderWidth: 1 },
  help: { fontSize: 13 },
  preview: { width: 112, height: 112, borderRadius: 18, alignSelf: 'center' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  remove: { alignSelf: 'center', padding: 4 },
});
