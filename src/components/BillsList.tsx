import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Eye, FileDown, Pencil, Printer, Share2, Trash2, Mail, Plus, Search } from 'lucide-react-native';
import type { Bill, Settings } from '../lib/types';
import { fmt } from '../lib/calc';
import { printBillPdf, shareBillPdf } from '../lib/pdf';
import { COLORS, sharedStyles } from './ui';

export type DateFilter = 'all' | 'today' | 'week' | 'month' | 'custom';

interface Props {
  bills: Bill[];
  settings: Settings;
  onNewBill: () => void;
  onEdit: (b: Bill) => void;
  onDelete: (b: Bill) => void;
  onView: (b: Bill) => void;
  autoFocusSearch?: boolean;
}

export function filterBills(bills: Bill[], query: string, df: DateFilter, from: string, to: string): Bill[] {
  const q = query.trim().toLowerCase();
  const now = new Date();
  let start: Date | null = null;
  let end: Date | null = null;
  if (df === 'today') {
    start = new Date(now.toDateString());
    end = new Date(now.toDateString());
  } else if (df === 'week') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    start = new Date(d.toDateString());
    end = new Date(now.toDateString());
  } else if (df === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.toDateString());
  } else if (df === 'custom') {
    start = from ? new Date(from) : null;
    end = to ? new Date(to) : null;
  }
  return bills.filter((b) => {
    if (q) {
      const hay = `${b.billNumber} ${b.partyName} ${b.vehicleNumber} ${b.billDate}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (start || end) {
      const bd = new Date(b.billDate);
      if (start && bd < new Date(start.toDateString())) return false;
      if (end && bd > new Date(new Date(end.toDateString()).getTime() + 86400000 - 1)) return false;
    }
    return true;
  });
}

export function statusOf(b: Bill): 'Paid' | 'Partially Paid' | 'Pending' {
  if (b.netAmount <= 0 || b.payment.received >= b.netAmount - 0.009) return 'Paid';
  return b.payment.received > 0 ? 'Partially Paid' : 'Pending';
}

export function statusColors(status: string): { bg: string; text: string } {
  if (status === 'Paid') return { bg: COLORS.emerald100, text: COLORS.emerald700 };
  if (status === 'Partially Paid') return { bg: COLORS.amber100, text: COLORS.amber700 };
  return { bg: COLORS.red100, text: COLORS.red700 };
}

export default function BillsList({
  bills,
  settings,
  onNewBill,
  onEdit,
  onDelete,
  onView,
  autoFocusSearch,
}: Props) {
  const [query, setQuery] = useState('');
  const [df, setDf] = useState<DateFilter>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const filtered = useMemo(() => filterBills(bills, query, df, from, to), [bills, query, df, from, to]);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>All Bills</Text>
          <Text style={styles.subtitle}>
            {filtered.length} of {bills.length} bills shown
          </Text>
        </View>
        <TouchableOpacity style={sharedStyles.btnPrimary} onPress={onNewBill}>
          <Plus size={16} color="#fff" />
          <Text style={sharedStyles.btnPrimaryText}>New Bill</Text>
        </TouchableOpacity>
      </View>

      <View style={sharedStyles.card}>
        <View style={styles.searchWrap}>
          <Search size={18} color={COLORS.slate400} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            autoFocus={autoFocusSearch}
            placeholder="Search bill no., customer, vehicle, date..."
            placeholderTextColor={COLORS.slate400}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {([
            ['all', 'All'],
            ['today', 'Today'],
            ['week', 'This Week'],
            ['month', 'This Month'],
            ['custom', 'Custom Range'],
          ] as [DateFilter, string][]).map(([id, label]) => {
            const active = df === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setDf(id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {df === 'custom' && (
          <View style={styles.customRow}>
            <TextInput
              style={[sharedStyles.input, { flex: 1, paddingVertical: 7, fontSize: 12 }]}
              placeholder="From YYYY-MM-DD"
              value={from}
              onChangeText={setFrom}
            />
            <Text style={{ color: COLORS.slate400, fontSize: 12 }}>to</Text>
            <TextInput
              style={[sharedStyles.input, { flex: 1, paddingVertical: 7, fontSize: 12 }]}
              placeholder="To YYYY-MM-DD"
              value={to}
              onChangeText={setTo}
            />
          </View>
        )}
      </View>

      {filtered.length === 0 ? (
        <View style={[sharedStyles.card, styles.emptyCard]}>
          <Search size={36} color={COLORS.slate300} />
          <Text style={styles.emptyTitle}>No bills found</Text>
          <Text style={styles.emptyDesc}>Try a different search or filter.</Text>
        </View>
      ) : (
        filtered.map((b) => {
          const st = statusOf(b);
          const badge = statusColors(st);
          return (
            <View key={b.id} style={[sharedStyles.card, { padding: 0, overflow: 'hidden' }]}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.billNo}>{b.billNumber}</Text>
                  <Text style={styles.billDate}>{b.billDate}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.text }]}>{st}</Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.partyName} numberOfLines={1}>
                  {b.partyName || 'Walk-in customer'}
                </Text>
                <Text style={styles.metaText} numberOfLines={1}>
                  {b.vehicleNumber || b.vehicleType || 'No vehicle'} • {b.journeyFrom || 'Journey not set'}
                </Text>

                <View style={styles.amountRow}>
                  <View>
                    <Text style={styles.netLabel}>NET AMOUNT</Text>
                    <Text style={styles.netVal}>₹{fmt(b.netAmount)}</Text>
                    {b.payment.received > 0 && (
                      <Text style={styles.balText}>
                        Recd ₹{fmt(b.payment.received)} • Bal ₹{fmt(b.payment.balance)}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.actionBar}>
                  <IconBtn onPress={() => onView(b)}>
                    <Eye size={17} color={COLORS.navy700} />
                  </IconBtn>
                  <IconBtn onPress={() => onEdit(b)}>
                    <Pencil size={17} color={COLORS.navy700} />
                  </IconBtn>
                  <IconBtn onPress={() => shareBillPdf(b, settings, `Export ${b.billNumber}.pdf`)}>
                    <FileDown size={17} color={COLORS.navy700} />
                  </IconBtn>
                  <IconBtn onPress={() => printBillPdf(b, settings)}>
                    <Printer size={17} color={COLORS.navy700} />
                  </IconBtn>
                  <IconBtn onPress={() => shareBillPdf(b, settings, `Share ${b.billNumber}.pdf`)}>
                    <Share2 size={17} color={COLORS.navy700} />
                  </IconBtn>
                  <IconBtn onPress={() => shareBillPdf(b, settings, `Email ${b.billNumber}.pdf`)}>
                    <Mail size={17} color={COLORS.navy700} />
                  </IconBtn>
                  <IconBtn danger onPress={() => onDelete(b)}>
                    <Trash2 size={17} color={COLORS.red600} />
                  </IconBtn>
                </View>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

function IconBtn({ children, onPress, danger }: { children: React.ReactNode; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.iconBtn, danger && { backgroundColor: '#fef2f2' }]}
    >
      {children}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 36 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy700 },
  subtitle: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.slate100,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: COLORS.slate800 },
  filterRow: { gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: COLORS.slate100,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  chipActive: { backgroundColor: COLORS.navy700 },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.slate600 },
  chipTextActive: { color: COLORS.white },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  emptyCard: { alignItems: 'center', paddingVertical: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.slate600, marginTop: 10 },
  emptyDesc: { fontSize: 13, color: COLORS.slate400, marginTop: 2 },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.navy50,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
  },
  billNo: { fontSize: 15, fontWeight: '800', color: COLORS.navy700 },
  billDate: { fontSize: 12, color: COLORS.slate500 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  cardBody: { padding: 14 },
  partyName: { fontSize: 15, fontWeight: '700', color: COLORS.slate800 },
  metaText: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  amountRow: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  netLabel: { fontSize: 10, fontWeight: '700', color: COLORS.slate400 },
  netVal: { fontSize: 18, fontWeight: '800', color: COLORS.navy700 },
  balText: { fontSize: 11, color: COLORS.slate500, marginTop: 2 },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.navy50,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
