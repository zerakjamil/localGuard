import React from 'react';
import { View, Text, Button } from 'react-native';
import i18n from './i18n';

const dynamicKey = 'buttons.play';

export function HomeScreen() {
  const key = dynamicKey;
  
  return (
    <View>
      <Text>Play now</Text>
      <Text>{i18n.t('buttons.start')}</Text>
      <Text>{i18n.t('common.save')}</Text>
      <Text>{i18n.t('common.cancel')}</Text>
      <Button title="Start battle" onPress={() => {}} />
      <Text>{i18n.t(key)}</Text>
    </View>
  );
}

export function ProfileScreen() {
  return (
    <View>
      <Text>{i18n.t('profile.edit.username')}</Text>
      <Text>{i18n.t('profile.edit.displayname')}</Text>
    </View>
  );
}

export function SettingsScreen() {
  return (
    <View>
      <Text>{i18n.t('settings.audio.music')}</Text>
      <Text>{i18n.t('settings.audio.sfx')}</Text>
    </View>
  );
}