import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Home, FileText, Settings as SettingsIcon, PenTool, CarFront, AlertTriangle } from 'lucide-react-native';
import Dashboard from './src/components/Dashboard';
import BillForm from './src/components/BillForm';
import BillsList from './src/components/BillsList';
import BillDetail from './src/components/BillDetail';
import SettingsScreen from './src/components/SettingsScreen';
import SignatureScreen from './src/components/SignatureScreen';
import { COLORS, ConfirmDialog, sharedStyles } from './src/components/ui';
import type { Bill, BillInput, Settings } from './src/lib/types';
import { DEFAULT_SETTINGS, emptyBillInput } from './src/lib/types';
import { billFromInput, billInputFromBill } from './src/lib/calc';
import {
  loadSettings,
  saveSettings,
  loadBills,
  loadBillSeq,
  saveBillSeq,
  insertBill,
  updateBill,
  deleteBill,
  generateUuid,
} from './src/lib/db';

type Screen = 'dashboard' | 'form' | 'bills' | 'settings' | 'signature';

export default function App() {
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [bills, setBills] = useState<Bill[]>([]);
  const [editingInput, setEditingInput] = useState<BillInput | null>(null);
  const [isNewBill, setIsNewBill] = useState(true);
  const [detailBill, setDetailBill] = useState<Bill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Bill | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [autoSearch, setAutoSearch] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [s, b, seq] = await Promise.all([loadSettings(), loadBills(), loadBillSeq()]);
      setSettings(s);
      setBills(b);
      return seq;
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not open local SQLite database.');
      return null;
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const startNewBill = async () => {
    setFormError(null);
    let seq = await loadBillSeq();
    const prefix = settings.rates.billPrefix || 'STT';
    let number = `${prefix}-${String(seq).padStart(4, '0')}`;
    while (bills.some((b) => b.billNumber === number)) {
      seq += 1;
      number = `${prefix}-${String(seq).padStart(4, '0')}`;
    }
    setEditingInput(emptyBillInput(number, settings.rates));
    setIsNewBill(true);
    setScreen('form');
  };

  const startEditBill = (b: Bill) => {
    setDetailBill(null);
    setFormError(null);
    setEditingInput(billInputFromBill(b));
    setIsNewBill(false);
    setScreen('form');
  };

  const saveCurrentBill = async (input: BillInput) => {
    setSaving(true);
    setFormError(null);
    try {
      if (isNewBill) {
        const bill = billFromInput(input, generateUuid(), new Date().toISOString());
        await insertBill(bill);
        const seq = await loadBillSeq();
        const used = parseInt(input.billNumber.split('-').pop() || '0', 10);
        if (!isNaN(used) && used >= seq) await saveBillSeq(used + 1);
      } else {
        const existing = bills.find((b) => b.billNumber === input.billNumber);
        if (!existing) throw new Error('Original bill not found; it may have been deleted.');
        const bill = billFromInput(input, existing.id, existing.createdAt);
        await updateBill(bill);
      }
      await refresh();
      setEditingInput(null);
      setScreen('bills');
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save the bill.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteBill(deleteTarget.id);
      setDeleteTarget(null);
      setDetailBill(null);
      await refresh();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not delete the bill.');
    }
  };

  const saveSettingsWrapped = async (s: Settings) => {
    await saveSettings(s);
    await refresh();
  };

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={styles.centerScreen}>
          <ActivityIndicator size="large" color={COLORS.navy700} />
          <Text style={styles.loadingText}>Loading Shivneri Billing...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (loadError) {
    return (
      <SafeAreaProvider>
        <View style={styles.centerScreen}>
          <AlertTriangle size={42} color="#f59e0b" />
          <Text style={styles.errTitle}>Could not load local database</Text>
          <Text style={styles.errDesc}>{loadError}</Text>
          <TouchableOpacity
            style={sharedStyles.btnPrimary}
            onPress={() => {
              setLoadError(null);
              setLoading(true);
              refresh().finally(() => setLoading(false));
            }}
          >
            <Text style={sharedStyles.btnPrimaryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaProvider>
    );
  }

  const navItems: [Screen, string, (active: boolean) => React.ReactNode][] = [
    ['dashboard', 'Home', (a) => <Home size={20} color={a ? COLORS.navy900 : COLORS.slate600} />],
    ['bills', 'Bills', (a) => <FileText size={20} color={a ? COLORS.navy900 : COLORS.slate600} />],
    ['signature', 'Signature', (a) => <PenTool size={20} color={a ? COLORS.navy900 : COLORS.slate600} />],
    ['settings', 'Settings', (a) => <SettingsIcon size={20} color={a ? COLORS.navy900 : COLORS.slate600} />],
  ];

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={COLORS.navy700} />
      <SafeAreaView style={styles.safeRoot} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.brandRow} onPress={() => setScreen('dashboard')}>
            {settings.logo ? (
              <Image source={{ uri: settings.logo }} style={styles.headerLogo} resizeMode="contain" />
            ) : (
              <View style={styles.headerIcon}>
                <CarFront size={20} color={COLORS.navy900} />
              </View>
            )}
            <View>
              <Text style={styles.brandTitle} numberOfLines={1}>Shivneri Tours and Travels</Text>
              <Text style={styles.brandSub}>Offline Billing Management</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.mainContent}>
          {screen === 'dashboard' && (
            <Dashboard
              bills={bills}
              settings={settings}
              onNewBill={startNewBill}
              onViewBills={() => {
                setAutoSearch(false);
                setScreen('bills');
              }}
              onSearchBills={() => {
                setAutoSearch(true);
                setScreen('bills');
              }}
              onOpenSettings={() => setScreen('settings')}
              onOpenRates={() => setScreen('settings')}
              onOpenSignature={() => setScreen('signature')}
              onOpenBill={(b) => setDetailBill(b)}
            />
          )}

          {screen === 'form' && editingInput && (
            <BillForm
              key={editingInput.billNumber + String(isNewBill)}
              initial={editingInput}
              isNew={isNewBill}
              saving={saving}
              error={formError}
              onSave={saveCurrentBill}
              onCancel={() => setScreen('bills')}
            />
          )}

          {screen === 'bills' && (
            <BillsList
              bills={bills}
              settings={settings}
              autoFocusSearch={autoSearch}
              onNewBill={startNewBill}
              onEdit={startEditBill}
              onDelete={(b) => setDeleteTarget(b)}
              onView={(b) => setDetailBill(b)}
            />
          )}

          {screen === 'settings' && (
            <SettingsScreen
              settings={settings}
              bills={bills}
              onSave={saveSettingsWrapped}
              onRefreshAll={async () => {
                await refresh();
              }}
            />
          )}

          {screen === 'signature' && <SignatureScreen settings={settings} onSave={saveSettingsWrapped} />}
        </View>

        <View style={styles.bottomNav}>
          {navItems.map(([id, label, renderIcon]) => {
            const active = screen === id || (id === 'bills' && screen === 'form');
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setScreen(id)}
                style={[styles.navTab, active && styles.navTabActive]}
              >
                {renderIcon(active)}
                <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <BillDetail
          bill={detailBill}
          settings={settings}
          onClose={() => setDetailBill(null)}
          onEdit={startEditBill}
          onDelete={(b) => setDeleteTarget(b)}
        />

        <ConfirmDialog
          open={!!deleteTarget}
          title="Delete this bill?"
          message={
            deleteTarget
              ? `Bill ${deleteTarget.billNumber} for ${deleteTarget.partyName || 'walk-in customer'} will be permanently removed.`
              : ''
          }
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeRoot: { flex: 1, backgroundColor: COLORS.navy700 },
  centerScreen: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 15, fontWeight: '700', color: COLORS.navy700 },
  errTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy700, marginTop: 12 },
  errDesc: { fontSize: 13, color: COLORS.slate600, textAlign: 'center', marginVertical: 12 },
  topBar: {
    backgroundColor: COLORS.navy700,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.navy800,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLogo: { width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.white },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.gold500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  brandSub: { color: COLORS.gold300, fontSize: 11, fontWeight: '600' },
  mainContent: { flex: 1, backgroundColor: COLORS.bg },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate200,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 12,
    gap: 3,
  },
  navTabActive: { backgroundColor: COLORS.gold500 },
  navLabel: { fontSize: 11, fontWeight: '700', color: COLORS.slate600 },
  navLabelActive: { color: COLORS.navy900 },
});
