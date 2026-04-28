import React from 'react';
import { View, Text, Button } from 'react-native';
import i18n from './i18n';

export function HomeScreen() {
  return (
    <View>
      <Text>{i18n.t('buttons.start')}</Text>
      <Text>{i18n.t('common.save')}</Text>
      <Button title={i18n.t('common.ok')} onPress={() => {}} />
    </View>
  );
}

export function SettingsScreen() {
  return (
    <View>
      <Text>{i18n.t('settings.audio.music')}</Text>
    </View>
  );
}