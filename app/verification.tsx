import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { palette } from '@/constants/theme';
import { isNetworkError } from '@/lib/errors';
import { useProfile } from '@/lib/profile';
import { supabase } from '@/lib/supabase';

// File names must match public.submit_kyc().
const documents = [
  {
    name: 'id-front',
    label: 'verification.idFront',
    hint: 'verification.idHint',
    selfie: false,
  },
  {
    name: 'id-back',
    label: 'verification.idBack',
    hint: 'verification.idHint',
    selfie: false,
  },
  {
    name: 'selfie',
    label: 'verification.selfie',
    hint: 'verification.selfieHint',
    selfie: true,
  },
] as const;
type DocumentName = (typeof documents)[number]['name'];

export default function VerificationScreen() {
  const { t } = useTranslation();
  const { profile, reload } = useProfile();
  const [uploaded, setUploaded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<DocumentName | 'submit'>();
  const [formError, setFormError] = useState<string>();
  const userId = profile?.id;

  const refreshUploaded = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.storage.from('kyc').list(userId);
    setUploaded(new Set(data?.map((f) => f.name)));
  }, [userId]);

  useEffect(() => {
    refreshUploaded();
  }, [refreshUploaded]);

  if (!profile) {
    return (
      <FormScreen title={t('verification.title')}>
        <ActivityIndicator color={palette.primary} />
      </FormScreen>
    );
  }

  const status = profile.kyc_status;
  if (status === 'pending' || status === 'verified') {
    return (
      <FormScreen title={t('verification.title')}>
        <View
          className={`flex-row items-center gap-3 rounded-2xl p-4 ${status === 'verified' ? 'bg-ok-tint' : 'bg-peri'}`}
        >
          <Ionicons
            name={status === 'verified' ? 'shield-checkmark' : 'time-outline'}
            size={24}
            color={status === 'verified' ? palette.ok : palette.primary}
          />
          <Text className="flex-1 font-body text-base text-ink">
            {t(`verification.${status}`)}
          </Text>
        </View>
      </FormScreen>
    );
  }

  const capture = async (doc: (typeof documents)[number]) => {
    setFormError(undefined);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return setFormError(t('verification.errors.camera'));
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.6,
      cameraType: doc.selfie ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    setBusy(doc.name);
    try {
      const body = await (await fetch(asset.uri)).arrayBuffer();
      const { error } = await supabase.storage
        .from('kyc')
        .upload(`${profile.id}/${doc.name}`, body, {
          contentType: asset.mimeType ?? 'image/jpeg',
          upsert: true,
        });
      if (error) throw error;
      setUploaded((u) => new Set(u).add(doc.name));
    } catch (e) {
      setFormError(
        isNetworkError(e) ? t('errors.network') : t('verification.errors.upload'),
      );
    } finally {
      setBusy(undefined);
    }
  };

  const allAdded = documents.every((d) => uploaded.has(d.name));

  const submit = async () => {
    setBusy('submit');
    setFormError(undefined);
    const { error } = await supabase.rpc('submit_kyc');
    if (error) {
      setFormError(
        t(
          isNetworkError(error)
            ? 'errors.network'
            : error.hint === 'kyc_incomplete'
              ? 'verification.errors.incomplete'
              : 'auth.errors.generic',
        ),
      );
      await refreshUploaded();
    } else {
      await reload();
    }
    setBusy(undefined);
  };

  return (
    <FormScreen
      title={t('verification.title')}
      subtitle={t('verification.subtitle')}
      error={formError}
    >
      {status === 'rejected' ? (
        <Text className="rounded-2xl bg-coral-tint p-4 font-body text-base text-coral">
          {t('verification.rejected')}
        </Text>
      ) : null}

      {documents.map((doc) => {
        const done = uploaded.has(doc.name);
        return (
          <View
            key={doc.name}
            className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-3"
          >
            <View
              className={`h-11 w-11 items-center justify-center rounded-xl ${done ? 'bg-ok-tint' : 'bg-peri'}`}
            >
              <Ionicons
                name={done ? 'checkmark' : doc.selfie ? 'person-outline' : 'card-outline'}
                size={22}
                color={done ? palette.ok : palette.primary}
              />
            </View>
            <View className="flex-1">
              <Text className="font-body-semibold text-base text-ink">
                {t(doc.label)}
              </Text>
              <Text className="font-body text-sm text-muted">
                {done ? t('verification.added') : t(doc.hint)}
              </Text>
            </View>
            <View className="w-28">
              <Button
                variant={done ? 'link' : 'secondary'}
                label={done ? t('verification.retake') : t('verification.add')}
                onPress={() => capture(doc)}
                loading={busy === doc.name}
                disabled={!!busy && busy !== doc.name}
              />
            </View>
          </View>
        );
      })}

      <View className="flex-row gap-2.5">
        <Ionicons name="lock-closed-outline" size={18} color={palette.muted} />
        <Text className="flex-1 font-body text-sm text-muted">
          {t('verification.privacy')}
        </Text>
      </View>

      <Button
        label={t('verification.submit')}
        onPress={submit}
        loading={busy === 'submit'}
        disabled={!allAdded || (!!busy && busy !== 'submit')}
      />
    </FormScreen>
  );
}
