import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';

import { FormScreen } from '@/components/FormScreen';
import { LanguagePicker } from '@/components/LanguagePicker';
import { ListGroup, ListRow } from '@/components/ListRow';
import { supabase } from '@/lib/supabase';

export default function SettingsScreen() {
  const { t } = useTranslation();
  return (
    <FormScreen title={t('settings.title')}>
      <ListGroup>
        <ListRow first label={t('settings.language')} value={<LanguagePicker />} />
      </ListGroup>
      <ListGroup>
        <ListRow
          first
          tone="danger"
          label={t('settings.signOut')}
          onPress={() => supabase.auth.signOut()}
        />
      </ListGroup>
      <Text className="text-center font-body text-xs text-muted">
        {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
      </Text>
    </FormScreen>
  );
}
