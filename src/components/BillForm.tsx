import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Car, CreditCard, FileText, MapPin, Package, Receipt, Route, Save, X, Calculator } from 'lucide-react-native';
import type { BillInput, PackageType } from '../lib/types';
import { computeTotals, fmt, num, paymentStatus } from '../lib/calc';
import { amountInWords } from '../lib/words';
import { COLORS, Field, SectionTitle, sharedStyles } from './ui';

interface Props {
  initial: BillInput;
  isNew: boolean;
  saving: boolean;
  error: string | null;
  onSave: (input: BillInput) => void;
  onCancel: () => void;
}

export default function BillForm({ initial, isNew, saving, error, onSave, onCancel }: Props) {
  const [f, setF] = useState<BillInput>(initial);
  const totals = useMemo(() => computeTotals(f), [f]);

  const set = (k: keyof BillInput, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const setPkg = (pkg: 'local' | 'outstation' | 'mumbai', k: string, v: string) =>
    setF((p) => ({ ...p, [pkg]: { ...p[pkg], [k]: v } }));
  const setAdd = (k: keyof BillInput['additional'], v: string) =>
    setF((p) => ({ ...p, additional: { ...p.additional, [k]: v } }));

  const totalDays = useMemo(() => {
    if (!f.startDate || !f.closeDate) return 0;
    const d = Math.round((new Date(f.closeDate).getTime() - new Date(f.startDate).getTime()) / 86400000) + 1;
    return d > 0 ? d : 0;
  }, [f.startDate, f.closeDate]);

  const status = paymentStatus(totals.netAmount, totals.amountReceived);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.topHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{isNew ? 'Create New Bill' : `Edit Bill ${f.billNumber}`}</Text>
            <Text style={styles.subtitle}>Amounts calculate automatically as you type.</Text>
          </View>
          <TouchableOpacity style={sharedStyles.btnOutline} onPress={onCancel}>
            <X size={16} color={COLORS.slate700} />
            <Text style={sharedStyles.btnOutlineText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={sharedStyles.card}>
          <SectionTitle icon={<FileText size={18} color={COLORS.navy700} />} title="Bill Information" />
          <View style={styles.row2}>
            <Field label="Bill Number" style={styles.half}>
              <TextInput
                style={[sharedStyles.input, { fontWeight: '700' }]}
                value={f.billNumber}
                onChangeText={(v) => set('billNumber', v)}
              />
            </Field>
            <Field label="Bill Date (YYYY-MM-DD)" style={styles.half}>
              <TextInput
                style={sharedStyles.input}
                value={f.billDate}
                onChangeText={(v) => set('billDate', v)}
                placeholder="2026-12-06"
              />
            </Field>
          </View>
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<CreditCard size={18} color={COLORS.navy700} />} title="Customer Information" />
          <Field label="Name of Party">
            <TextInput
              style={sharedStyles.input}
              value={f.partyName}
              onChangeText={(v) => set('partyName', v)}
              placeholder="Customer / company name"
            />
          </Field>
          <Field label="GST Number">
            <TextInput
              style={sharedStyles.input}
              value={f.gstNumber}
              onChangeText={(v) => set('gstNumber', v)}
              autoCapitalize="characters"
            />
          </Field>
          <Field label="Customer Address">
            <TextInput
              style={sharedStyles.input}
              value={f.partyAddress}
              onChangeText={(v) => set('partyAddress', v)}
            />
          </Field>
          <Field label="Used By / Contact Person">
            <TextInput
              style={sharedStyles.input}
              value={f.usedBy}
              onChangeText={(v) => set('usedBy', v)}
            />
          </Field>
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<Car size={18} color={COLORS.navy700} />} title="Vehicle Information" />
          <View style={styles.row2}>
            <Field label="Vehicle Type" style={styles.half}>
              <TextInput
                style={sharedStyles.input}
                value={f.vehicleType}
                onChangeText={(v) => set('vehicleType', v)}
                placeholder="e.g. Swift Dzire"
              />
            </Field>
            <Field label="Vehicle Number" style={styles.half}>
              <TextInput
                style={sharedStyles.input}
                value={f.vehicleNumber}
                onChangeText={(v) => set('vehicleNumber', v)}
                placeholder="MH 12 AB 1234"
                autoCapitalize="characters"
              />
            </Field>
          </View>
          <Field label="Driver Name">
            <TextInput
              style={sharedStyles.input}
              value={f.driverName}
              onChangeText={(v) => set('driverName', v)}
            />
          </Field>
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<MapPin size={18} color={COLORS.navy700} />} title="Journey Information" />
          <View style={styles.row2}>
            <Field label="Journey From" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.journeyFrom} onChangeText={(v) => set('journeyFrom', v)} />
            </Field>
            <Field label="Journey To (Optional)" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.journeyTo} onChangeText={(v) => set('journeyTo', v)} />
            </Field>
          </View>
          <Field label="Journey Period / Travel Date">
            <TextInput
              style={sharedStyles.input}
              value={f.journeyPeriod}
              onChangeText={(v) => set('journeyPeriod', v)}
              placeholder="e.g. 05 Dec 2026"
            />
          </Field>
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<Route size={18} color={COLORS.navy700} />} title="Usage Details" />
          <View style={styles.row2}>
            <Field label="Starting Date" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.startDate} onChangeText={(v) => set('startDate', v)} placeholder="YYYY-MM-DD" />
            </Field>
            <Field label="Closing Date" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.closeDate} onChangeText={(v) => set('closeDate', v)} placeholder="YYYY-MM-DD" />
            </Field>
          </View>
          <View style={styles.row2}>
            <Field label="Starting Kms" style={styles.half}>
              <NumIn value={f.startKms} onChange={(v) => set('startKms', v)} />
            </Field>
            <Field label="Closing Kms" style={styles.half}>
              <NumIn value={f.closeKms} onChange={(v) => set('closeKms', v)} />
            </Field>
          </View>
          <View style={styles.row2}>
            <Field label="Starting Time (HH:MM)" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.startTime} onChangeText={(v) => set('startTime', v)} placeholder="09:00" />
            </Field>
            <Field label="Closing Time (HH:MM)" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.closeTime} onChangeText={(v) => set('closeTime', v)} placeholder="18:30" />
            </Field>
          </View>
          <Field label="Number of Days">
            <NumIn value={f.days} onChange={(v) => set('days', v)} />
          </Field>

          <View style={styles.readoutGrid}>
            <Readout label="Total Kms" value={totals.totalKms ? `${totals.totalKms} kms` : '-'} />
            <Readout label="Total Hours" value={totals.totalHours ? `${totals.totalHours} hrs` : '-'} />
            <Readout label="Days" value={num(f.days) ? `${num(f.days)} day(s)` : totalDays ? `${totalDays} day(s)` : '-'} />
            <Readout
              label="Hrs / Day"
              value={totals.totalHours && num(f.days) ? `${fmt(totals.totalHours / num(f.days))} hrs` : '-'}
            />
          </View>
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<Package size={18} color={COLORS.navy700} />} title="Package and Charges" />
          <View style={styles.pkgTabs}>
            {([
              ['local', 'Local / Airport'],
              ['outstation', 'Outstation 300km'],
              ['mumbai', 'Mumbai Drop'],
            ] as [PackageType, string][]).map(([id, label]) => {
              const active = f.packageType === id;
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => set('packageType', id)}
                  style={[styles.pkgTab, active && styles.pkgTabActive]}
                >
                  <Text style={[styles.pkgTabText, active && styles.pkgTabTextActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {f.packageType === 'local' && (
            <View style={styles.pkgPanel}>
              <Text style={styles.pkgPanelTitle}>Local Package / Airport Drop & Pick Up</Text>
              <Field label="Min Charges (8 Hrs / 80 Kms)">
                <NumIn value={f.local.minCharges} onChange={(v) => setPkg('local', 'minCharges', v)} />
              </Field>
              <View style={styles.row2}>
                <Field label="Extra Hours" style={styles.half}>
                  <NumIn value={f.local.extraHours} onChange={(v) => setPkg('local', 'extraHours', v)} />
                </Field>
                <Field label="Extra Hour Rate" style={styles.half}>
                  <NumIn value={f.local.extraHourRate} onChange={(v) => setPkg('local', 'extraHourRate', v)} />
                </Field>
              </View>
              <View style={styles.row2}>
                <Field label="Extra Kilometers" style={styles.half}>
                  <NumIn value={f.local.extraKms} onChange={(v) => setPkg('local', 'extraKms', v)} />
                </Field>
                <Field label="Extra Km Rate" style={styles.half}>
                  <NumIn value={f.local.extraKmRate} onChange={(v) => setPkg('local', 'extraKmRate', v)} />
                </Field>
              </View>
              <View style={styles.readoutGrid}>
                <Readout label="Extra Hrs Amt" value={`₹${fmt(totals.localExtraHoursAmount)}`} />
                <Readout label="Extra Kms Amt" value={`₹${fmt(totals.localExtraKmsAmount)}`} />
                <Readout label="Local Package Total" value={`₹${fmt(totals.localTotal)}`} highlight />
              </View>
            </View>
          )}

          {f.packageType === 'outstation' && (
            <View style={styles.pkgPanel}>
              <Text style={styles.pkgPanelTitle}>Outstation Package / 300 Kms Per Day</Text>
              <View style={styles.row2}>
                <Field label="Min Avg Kms/Day" style={styles.half}>
                  <NumIn value={f.outstation.minAvgKms} onChange={(v) => setPkg('outstation', 'minAvgKms', v)} />
                </Field>
                <Field label="Rate Per Km" style={styles.half}>
                  <NumIn value={f.outstation.ratePerKm} onChange={(v) => setPkg('outstation', 'ratePerKm', v)} />
                </Field>
              </View>
              <View style={styles.row2}>
                <Field label="Number of Days" style={styles.half}>
                  <NumIn value={f.outstation.days} onChange={(v) => setPkg('outstation', 'days', v)} />
                </Field>
                <Field label="Extra Kilometers" style={styles.half}>
                  <NumIn value={f.outstation.extraKms} onChange={(v) => setPkg('outstation', 'extraKms', v)} />
                </Field>
              </View>
              <Field label="Extra Km Rate">
                <NumIn value={f.outstation.extraKmRate} onChange={(v) => setPkg('outstation', 'extraKmRate', v)} />
              </Field>
              <View style={styles.readoutGrid}>
                <Readout label="Total Running" value={`${fmt(totals.outstationTotalKms)} kms`} />
                <Readout label="Running Amt" value={`₹${fmt(totals.outstationBaseAmount)}`} />
                <Readout label="Extra Kms Amt" value={`₹${fmt(totals.outstationExtraAmount)}`} />
                <Readout label="Outstation Total" value={`₹${fmt(totals.outstationTotal)}`} highlight />
              </View>
            </View>
          )}

          {f.packageType === 'mumbai' && (
            <View style={styles.pkgPanel}>
              <Text style={styles.pkgPanelTitle}>Mumbai Drop & Pick Up Package</Text>
              <Field label="Lump Sum Amount">
                <NumIn value={f.mumbai.lumpSum} onChange={(v) => setPkg('mumbai', 'lumpSum', v)} />
              </Field>
              <View style={styles.row2}>
                <Field label="Extra Kilometers" style={styles.half}>
                  <NumIn value={f.mumbai.extraKms} onChange={(v) => setPkg('mumbai', 'extraKms', v)} />
                </Field>
                <Field label="Extra Km Rate" style={styles.half}>
                  <NumIn value={f.mumbai.extraKmRate} onChange={(v) => setPkg('mumbai', 'extraKmRate', v)} />
                </Field>
              </View>
              <View style={styles.row2}>
                <Field label="Driver Allow / Day" style={styles.half}>
                  <NumIn value={f.mumbai.driverAllowancePerDay} onChange={(v) => setPkg('mumbai', 'driverAllowancePerDay', v)} />
                </Field>
                <Field label="Number of Days" style={styles.half}>
                  <NumIn value={f.mumbai.days} onChange={(v) => setPkg('mumbai', 'days', v)} />
                </Field>
              </View>
              <View style={styles.row2}>
                <Field label="Late Night Rate" style={styles.half}>
                  <NumIn value={f.mumbai.lateNightRate} onChange={(v) => setPkg('mumbai', 'lateNightRate', v)} />
                </Field>
                <Field label="Number of Nights" style={styles.half}>
                  <NumIn value={f.mumbai.nights} onChange={(v) => setPkg('mumbai', 'nights', v)} />
                </Field>
              </View>
              <View style={styles.readoutGrid}>
                <Readout label="Extra Kms Amt" value={`₹${fmt(totals.mumbaiExtraKmsAmount)}`} />
                <Readout label="Driver Allowance" value={`₹${fmt(totals.mumbaiDriverAllowance)}`} />
                <Readout label="Late Night Amt" value={`₹${fmt(totals.mumbaiLateNightAmount)}`} />
                <Readout label="Mumbai Total" value={`₹${fmt(totals.mumbaiTotal)}`} highlight />
              </View>
            </View>
          )}

          <Text style={[styles.pkgPanelTitle, { marginTop: 14 }]}>Additional Charges</Text>
          <View style={styles.row2}>
            <Field label="Toll Taxes" style={styles.half}>
              <NumIn value={f.additional.toll} onChange={(v) => setAdd('toll', v)} />
            </Field>
            <Field label="DA Charges" style={styles.half}>
              <NumIn value={f.additional.da} onChange={(v) => setAdd('da', v)} />
            </Field>
          </View>
          <View style={styles.row2}>
            <Field label="Permit Charges" style={styles.half}>
              <NumIn value={f.additional.permit} onChange={(v) => setAdd('permit', v)} />
            </Field>
            <Field label="Parking Charges" style={styles.half}>
              <NumIn value={f.additional.parking} onChange={(v) => setAdd('parking', v)} />
            </Field>
          </View>
          <View style={styles.row2}>
            <Field label="Other Charges" style={styles.half}>
              <NumIn value={f.additional.other} onChange={(v) => setAdd('other', v)} />
            </Field>
            <Field label="Discount Deduction" style={styles.half}>
              <NumIn value={f.discount} onChange={(v) => set('discount', v)} />
            </Field>
          </View>
          <Readout label="Additional Charges Total" value={`₹${fmt(totals.additionalTotal)}`} />
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<Receipt size={18} color={COLORS.navy700} />} title="GST and Bill Summary" />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Apply GST to this bill</Text>
            <Switch
              value={f.gstEnabled}
              onValueChange={(v) => set('gstEnabled', v)}
              trackColor={{ false: COLORS.slate300, true: COLORS.navy700 }}
            />
          </View>
          <View style={styles.row2}>
            <Field label="CGST %" style={styles.half}>
              <NumIn value={f.cgstPercent} onChange={(v) => set('cgstPercent', v)} />
            </Field>
            <Field label="SGST %" style={styles.half}>
              <NumIn value={f.sgstPercent} onChange={(v) => set('sgstPercent', v)} />
            </Field>
          </View>
          <Field label="Advance Received (Deducted)">
            <NumIn value={f.advance} onChange={(v) => set('advance', v)} />
          </Field>

          <View style={styles.breakdownCard}>
            <View style={styles.breakdownHdr}>
              <Text style={styles.breakdownHdrText}>Calculation Breakdown</Text>
            </View>
            <View style={styles.breakdownBody}>
              <Row label={`${packageLabel(f.packageType)} charges`} value={fmt(totals.packageTotal)} />
              <Row label="Additional charges" value={fmt(totals.additionalTotal)} />
              <Row label="Subtotal" value={fmt(totals.subtotal)} bold />
              <Row label="Discount" value={`- ${fmt(num(f.discount))}`} />
              <Row label="Taxable Amount" value={fmt(totals.taxable)} bold />
              {f.gstEnabled && <Row label={`CGST @ ${num(f.cgstPercent)}%`} value={fmt(totals.cgst)} />}
              {f.gstEnabled && <Row label={`SGST @ ${num(f.sgstPercent)}%`} value={fmt(totals.sgst)} />}
              <Row label="Advance Received" value={`- ${fmt(num(f.advance))}`} />
              <View style={styles.netRow}>
                <Text style={styles.netLabel}>Net Balance Amount</Text>
                <Text style={styles.netVal}>₹{fmt(totals.netAmount)}</Text>
              </View>
            </View>
            <View style={styles.wordsFooter}>
              <Text style={styles.wordsText}>{amountInWords(totals.netAmount)}</Text>
            </View>
          </View>
        </View>

        <View style={sharedStyles.card}>
          <SectionTitle icon={<Calculator size={18} color={COLORS.navy700} />} title="Payment Details" />
          <View style={styles.row2}>
            <Field label="Amount Received" style={styles.half}>
              <NumIn value={f.amountReceived} onChange={(v) => set('amountReceived', v)} />
            </Field>
            <Field label="Payment Date" style={styles.half}>
              <TextInput style={sharedStyles.input} value={f.paymentDate} onChangeText={(v) => set('paymentDate', v)} placeholder="YYYY-MM-DD" />
            </Field>
          </View>
          <View style={styles.readoutGrid}>
            <Readout label="Remaining Balance" value={`₹${fmt(totals.balance)}`} />
            <View style={styles.readoutBox}>
              <Text style={styles.readoutLabel}>Payment Status</Text>
              <Text
                style={[
                  styles.readoutVal,
                  {
                    color:
                      status === 'Paid'
                        ? COLORS.emerald700
                        : status === 'Partially Paid'
                        ? COLORS.amber700
                        : COLORS.red600,
                  },
                ]}
              >
                {status}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footerActions}>
          <TouchableOpacity style={[sharedStyles.btnOutline, { flex: 1 }]} onPress={onCancel}>
            <X size={16} color={COLORS.slate700} />
            <Text style={sharedStyles.btnOutlineText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[sharedStyles.btnPrimary, { flex: 2 }, saving && { opacity: 0.6 }]}
            onPress={() => onSave(f)}
            disabled={saving}
          >
            <Save size={16} color="#fff" />
            <Text style={sharedStyles.btnPrimaryText}>{saving ? 'Saving...' : 'Save Bill'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function packageLabel(pt: PackageType): string {
  return pt === 'local' ? 'Local Package' : pt === 'outstation' ? 'Outstation Package' : 'Mumbai Drop & Pick Up';
}

function NumIn({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <TextInput
      style={sharedStyles.input}
      keyboardType="decimal-pad"
      value={value}
      onChangeText={onChange}
      placeholder="0"
      placeholderTextColor={COLORS.slate400}
    />
  );
}

function Readout({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={[styles.readoutBox, highlight && { backgroundColor: COLORS.navy700 }]}>
      <Text style={[styles.readoutLabel, highlight && { color: COLORS.navy100 }]}>{label}</Text>
      <Text style={[styles.readoutVal, highlight && { color: COLORS.white }]}>{value}</Text>
    </View>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.calcRow}>
      <Text style={[styles.calcLabel, bold && { fontWeight: '700', color: COLORS.slate800 }]}>{label}</Text>
      <Text style={[styles.calcVal, bold && { fontWeight: '700', color: COLORS.slate800 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  topHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.navy700 },
  subtitle: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  errorBanner: {
    backgroundColor: COLORS.red100,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: COLORS.red700, fontSize: 13, fontWeight: '600' },
  row2: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  half: { flex: 1 },
  readoutGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  readoutBox: {
    backgroundColor: COLORS.slate100,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: '47%',
    flex: 1,
  },
  readoutLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', color: COLORS.slate500 },
  readoutVal: { fontSize: 14, fontWeight: '800', color: COLORS.navy700, marginTop: 2 },
  pkgTabs: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  pkgTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.slate200,
    alignItems: 'center',
  },
  pkgTabActive: { backgroundColor: COLORS.navy700, borderColor: COLORS.navy700 },
  pkgTabText: { fontSize: 11, fontWeight: '700', color: COLORS.slate600, textAlign: 'center' },
  pkgTabTextActive: { color: COLORS.white },
  pkgPanel: {
    backgroundColor: COLORS.navy50,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.navy100,
  },
  pkgPanelTitle: { fontSize: 13, fontWeight: '800', color: COLORS.navy700, marginBottom: 10 },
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
  breakdownCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.navy100,
    overflow: 'hidden',
    marginTop: 8,
  },
  breakdownHdr: { backgroundColor: COLORS.navy700, paddingHorizontal: 14, paddingVertical: 10 },
  breakdownHdrText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  breakdownBody: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: COLORS.white },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
  },
  calcLabel: { fontSize: 13, color: COLORS.slate600 },
  calcVal: { fontSize: 13, color: COLORS.slate600 },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: COLORS.navy50,
    marginHorizontal: -14,
    paddingHorizontal: 14,
  },
  netLabel: { fontSize: 14, fontWeight: '800', color: COLORS.navy700 },
  netVal: { fontSize: 17, fontWeight: '800', color: COLORS.navy700 },
  wordsFooter: { backgroundColor: COLORS.gold50, paddingHorizontal: 14, paddingVertical: 10 },
  wordsText: { fontSize: 12, fontWeight: '700', color: COLORS.navy800 },
  footerActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
