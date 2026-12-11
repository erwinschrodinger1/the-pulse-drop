import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { FormScreen } from '@/components/FormScreen';
import { isLegalDoc, legalDoc } from '@/lib/legal';

// Terms of Use, Privacy Policy and How credits work, in the app language (English fallback).
export default function LegalScreen() {
  const { t, i18n } = useTranslation();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = legalDoc(isLegalDoc(doc) ? doc : 'terms', i18n.language);

  return (
    <FormScreen title={d.title} subtitle={t('legal.updated', { date: d.updated })}>
      <Text className="font-body text-base text-ink">{d.intro}</Text>
      {d.sections.map((s) => (
        <View key={s.heading} className="gap-2">
          <Text className="font-display-bold text-lg text-ink">{s.heading}</Text>
          {s.paragraphs?.map((p) => (
            <Text key={p} className="font-body text-base text-ink">
              {p}
            </Text>
          ))}
          {s.bullets?.map((b) => (
            <View key={b} className="flex-row gap-2.5 pl-1">
              <Text className="font-body text-base text-primary">•</Text>
              <Text className="flex-1 font-body text-base text-ink">{b}</Text>
            </View>
          ))}
        </View>
      ))}
    </FormScreen>
  );
}
