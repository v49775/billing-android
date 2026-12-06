import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { PenTool, ImageUp, Trash2, Save } from 'lucide-react-native';
import type { Settings } from '../lib/types';
import { COLORS, SectionTitle, sharedStyles } from './ui';

interface Props {
  settings: Settings;
  onSave: (s: Settings) => Promise<void>;
}

export default function SignatureScreen({ settings, onSave }: Props) {
  const [draft, setDraft] = useState<Settings>(settings);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const pickSignature = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.9,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      const mime = res.assets[0].mimeType || 'image/png';
      setDraft((p) => ({ ...p, signature: `data:${mime};base64,${res.assets[0].base64}` }));
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      await onSave(draft);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={{ marginBottom: 14 }}>
        <Text style={styles.title}>Signature Settings</Text>
        <Text style={styles.subtitle}>
          Upload the proprietor&apos;s signature once. It will appear on every bill automatically.
        </Text>
      </View>

      {saved && (
        <View style={styles.savedBanner}>
          <Text style={styles.savedText}>Signature saved to local database.</Text>
        </View>
      )}

      <View style={sharedStyles.card}>
        <SectionTitle icon={<PenTool size={18} color={COLORS.navy700} />} title="Proprietor Signature" />

        <View style={styles.dropZone}>
          {draft.signature ? (
            <View style={{ alignItems: 'center' }}>
              <Image source={{ uri: draft.signature }} style={styles.sigImg} resizeMode="contain" />
              <Text style={styles.savedTag}>SAVED SIGNATURE</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <PenTool size={34} color={COLORS.slate300} />
              <Text style={styles.noSigTitle}>No signature uploaded yet</Text>
              <Text style={styles.noSigSub}>Select a PNG or JPG image of the signature</Text>
            </View>
          )}
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity style={[sharedStyles.btnPrimary, { flex: 1 }]} onPress={pickSignature}>
            <ImageUp size={16} color="#fff" />
            <Text style={sharedStyles.btnPrimaryText}>{draft.signature ? 'Replace' : 'Upload Signature'}</Text>
          </TouchableOpacity>
          {draft.signature && (
            <TouchableOpacity
              style={sharedStyles.btnDanger}
              onPress={() => setDraft((p) => ({ ...p, signature: null }))}
            >
              <Trash2 size={16} color="#fff" />
              <Text style={sharedStyles.btnPrimaryText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.previewBox}>
          <Text style={styles.previewLabel}>HOW IT APPEARS ON THE BILL</Text>
          <View style={styles.sigAlign}>
            {draft.signature && <Image source={{ uri: draft.signature }} style={styles.previewSig} resizeMode="contain" />}
            <View style={styles.sigLine} />
            <Text style={styles.sigFirm}>Shivneri Tours &amp; Travels</Text>
            <Text style={styles.sigRole}>Proprietor</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[sharedStyles.btnPrimary, { marginTop: 18 }, busy && { opacity: 0.6 }]}
          onPress={save}
          disabled={busy}
        >
          <Save size={16} color="#fff" />
          <Text style={sharedStyles.btnPrimaryText}>{busy ? 'Saving...' : 'Save Signature'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy700 },
  subtitle: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  savedBanner: {
    backgroundColor: COLORS.emerald100,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  savedText: { color: COLORS.emerald700, fontWeight: '700', fontSize: 13 },
  dropZone: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.slate300,
    borderRadius: 14,
    backgroundColor: COLORS.slate100,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sigImg: { width: 200, height: 90 },
  savedTag: { fontSize: 10, fontWeight: '700', color: COLORS.slate400, marginTop: 8 },
  noSigTitle: { fontSize: 14, fontWeight: '700', color: COLORS.slate600, marginTop: 8 },
  noSigSub: { fontSize: 12, color: COLORS.slate400, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  previewBox: {
    marginTop: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.navy100,
    padding: 14,
  },
  previewLabel: { fontSize: 10, fontWeight: '700', color: COLORS.slate400, marginBottom: 12 },
  sigAlign: { alignItems: 'flex-end' },
  previewSig: { width: 130, height: 55 },
  sigLine: { width: 170, height: 1, backgroundColor: COLORS.slate400, marginTop: 4 },
  sigFirm: { fontSize: 13, fontWeight: '800', color: COLORS.navy700, marginTop: 4 },
  sigRole: { fontSize: 11, color: COLORS.slate500 },
});
