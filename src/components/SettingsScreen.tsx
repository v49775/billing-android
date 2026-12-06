import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Switch,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Building2, ImageUp, Save, Trash2, Download, Upload, Receipt, FileText } from 'lucide-react-native';
import type { Bill, Settings } from '../lib/types';
import { restoreFullBackup } from '../lib/db';
import { COLORS, Field, SectionTitle, sharedStyles } from './ui';

interface Props {
  settings: Settings;
  bills: Bill[];
  onSave: (s: Settings) => Promise<void>;
  onRefreshAll: () => Promise<void>;
}

export default function SettingsScreen({ settings, bills, onSave, onRefreshAll }: Props) {
  const [draft, setDraft] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const setCompany = (k: keyof Settings['company'], v: string) =>
    setDraft((p) => ({ ...p, company: { ...p.company, [k]: v } }));
  const setRate = (k: keyof Settings['rates'], v: string | boolean) =>
    setDraft((p) => ({ ...p, rates: { ...p.rates, [k]: v } }));

  const pickLogo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      const mime = res.assets[0].mimeType || 'image/png';
      setDraft((p) => ({ ...p, logo: `data:${mime};base64,${res.assets[0].base64}` }));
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

  const exportBackup = async () => {
    try {
      const payload = { settings: draft, bills, exportedAt: new Date().toISOString() };
      const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory || '';
      const fileUri = `${baseDir}shivneri-backup-${new Date().toISOString().slice(0, 10)}.json`;
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2), {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Export Shivneri Billing Backup',
        });
      }
    } catch (e) {
      Alert.alert('Backup failed', e instanceof Error ? e.message : 'Could not export backup.');
    }
  };

  const importBackup = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (res.canceled || !res.assets?.[0]) return;
      const raw = await FileSystem.readAsStringAsync(res.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const parsed = JSON.parse(raw) as { settings?: Settings; bills?: Bill[] };
      const count = await restoreFullBackup(parsed);
      if (parsed.settings) {
        setDraft((p) => ({ ...p, ...parsed.settings }));
      }
      await onRefreshAll();
      Alert.alert('Restore Complete', `Restored settings and ${count} bill(s) into local SQLite database.`);
    } catch {
      Alert.alert('Invalid Backup', 'This file could not be read as a valid Shivneri backup JSON.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={{ marginBottom: 14 }}>
        <Text style={styles.title}>Company Settings</Text>
        <Text style={styles.subtitle}>These details appear on every generated bill.</Text>
      </View>

      {saved && (
        <View style={styles.savedBanner}>
          <Text style={styles.savedText}>Settings saved to local database.</Text>
        </View>
      )}

      <View style={sharedStyles.card}>
        <SectionTitle icon={<Building2 size={18} color={COLORS.navy700} />} title="Company Information" />
        <Field label="Company Name">
          <TextInput style={sharedStyles.input} value={draft.company.name} onChangeText={(v) => setCompany('name', v)} />
        </Field>
        <Field label="Email">
          <TextInput style={sharedStyles.input} value={draft.company.email} onChangeText={(v) => setCompany('email', v)} keyboardType="email-address" />
        </Field>
        <Field label="Address">
          <TextInput style={sharedStyles.input} value={draft.company.address} onChangeText={(v) => setCompany('address', v)} multiline />
        </Field>
        <View style={styles.row2}>
          <Field label="Mobile 1" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} value={draft.company.mobile1} onChangeText={(v) => setCompany('mobile1', v)} keyboardType="phone-pad" />
          </Field>
          <Field label="Mobile 2" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} value={draft.company.mobile2} onChangeText={(v) => setCompany('mobile2', v)} keyboardType="phone-pad" />
          </Field>
        </View>
        <Field label="Website">
          <TextInput style={sharedStyles.input} value={draft.company.website} onChangeText={(v) => setCompany('website', v)} />
        </Field>
        <View style={styles.row2}>
          <Field label="GSTIN" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} value={draft.company.gstin} onChangeText={(v) => setCompany('gstin', v)} />
          </Field>
          <Field label="PAN Number" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} value={draft.company.pan} onChangeText={(v) => setCompany('pan', v)} />
          </Field>
        </View>
        <Field label="SAC Number">
          <TextInput style={sharedStyles.input} value={draft.company.sac} onChangeText={(v) => setCompany('sac', v)} />
        </Field>
      </View>

      <View style={sharedStyles.card}>
        <SectionTitle icon={<ImageUp size={18} color={COLORS.navy700} />} title="Company Logo" />
        <View style={styles.logoRow}>
          {draft.logo ? (
            <Image source={{ uri: draft.logo }} style={styles.logoPreview} resizeMode="contain" />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Text style={{ fontSize: 11, color: COLORS.slate400 }}>No logo</Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 8 }}>
            <TouchableOpacity style={sharedStyles.btnOutline} onPress={pickLogo}>
              <ImageUp size={16} color={COLORS.slate700} />
              <Text style={sharedStyles.btnOutlineText}>Upload Logo</Text>
            </TouchableOpacity>
            {draft.logo && (
              <TouchableOpacity style={sharedStyles.btnDanger} onPress={() => setDraft((p) => ({ ...p, logo: null }))}>
                <Trash2 size={16} color="#fff" />
                <Text style={sharedStyles.btnPrimaryText}>Remove Logo</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      <View style={sharedStyles.card}>
        <SectionTitle icon={<Receipt size={18} color={COLORS.navy700} />} title="Default Rates and GST" />
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>GST enabled by default</Text>
          <Switch
            value={draft.rates.gstEnabled}
            onValueChange={(v) => setRate('gstEnabled', v)}
            trackColor={{ false: COLORS.slate300, true: COLORS.navy700 }}
          />
        </View>
        <View style={styles.row2}>
          <Field label="CGST %" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.cgstPercent)} onChangeText={(v) => setRate('cgstPercent', v)} />
          </Field>
          <Field label="SGST %" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.sgstPercent)} onChangeText={(v) => setRate('sgstPercent', v)} />
          </Field>
        </View>
        <Field label="Bill Number Prefix">
          <TextInput style={sharedStyles.input} value={draft.rates.billPrefix} onChangeText={(v) => setRate('billPrefix', v)} />
        </Field>
        <View style={styles.row2}>
          <Field label="Local Min (8h/80km)" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.localMinCharges)} onChangeText={(v) => setRate('localMinCharges', v)} />
          </Field>
          <Field label="Local Extra Hr Rate" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.localExtraHourRate)} onChangeText={(v) => setRate('localExtraHourRate', v)} />
          </Field>
        </View>
        <View style={styles.row2}>
          <Field label="Local Extra Km Rate" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.localExtraKmRate)} onChangeText={(v) => setRate('localExtraKmRate', v)} />
          </Field>
          <Field label="Outstation Min Kms/Day" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.outstationMinKms)} onChangeText={(v) => setRate('outstationMinKms', v)} />
          </Field>
        </View>
        <View style={styles.row2}>
          <Field label="Outstation Rate/Km" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.outstationRatePerKm)} onChangeText={(v) => setRate('outstationRatePerKm', v)} />
          </Field>
          <Field label="Mumbai Lump Sum" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.mumbaiLumpSum)} onChangeText={(v) => setRate('mumbaiLumpSum', v)} />
          </Field>
        </View>
        <View style={styles.row2}>
          <Field label="Mumbai Extra Km Rate" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.mumbaiExtraKmRate)} onChangeText={(v) => setRate('mumbaiExtraKmRate', v)} />
          </Field>
          <Field label="Mumbai Driver Allow" style={{ flex: 1 }}>
            <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.mumbaiDriverAllowance)} onChangeText={(v) => setRate('mumbaiDriverAllowance', v)} />
          </Field>
        </View>
        <Field label="Mumbai Late Night Rate">
          <TextInput style={sharedStyles.input} keyboardType="decimal-pad" value={String(draft.rates.mumbaiLateNightRate)} onChangeText={(v) => setRate('mumbaiLateNightRate', v)} />
        </Field>
      </View>

      <View style={sharedStyles.card}>
        <SectionTitle icon={<FileText size={18} color={COLORS.navy700} />} title="Terms and Conditions" />
        <TextInput
          style={[sharedStyles.input, { minHeight: 130, textAlignVertical: 'top' }]}
          multiline
          value={draft.rates.terms}
          onChangeText={(v) => setRate('terms', v)}
        />
      </View>

      <View style={sharedStyles.card}>
        <SectionTitle icon={<Download size={18} color={COLORS.navy700} />} title="Backup and Restore" />
        <View style={{ gap: 10 }}>
          <TouchableOpacity style={sharedStyles.btnOutline} onPress={exportBackup}>
            <Download size={16} color={COLORS.slate700} />
            <Text style={sharedStyles.btnOutlineText}>Export Full Backup (Bills + Settings)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={sharedStyles.btnOutline} onPress={importBackup}>
            <Upload size={16} color={COLORS.slate700} />
            <Text style={sharedStyles.btnOutlineText}>Restore Backup JSON</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.helperText}>
          Exports a JSON file of all bills and settings. Restoring imports both settings and bills directly into SQLite.
        </Text>
      </View>

      <TouchableOpacity style={[sharedStyles.btnPrimary, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}>
        <Save size={18} color="#fff" />
        <Text style={sharedStyles.btnPrimaryText}>{busy ? 'Saving...' : 'Save Settings'}</Text>
      </TouchableOpacity>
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
  row2: { flexDirection: 'row', gap: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  logoPreview: {
    width: 80,
    height: 80,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.slate300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.slate100,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: COLORS.slate700 },
  helperText: { fontSize: 11.5, color: COLORS.slate500, marginTop: 10, lineHeight: 16 },
});
