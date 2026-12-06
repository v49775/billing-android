import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import {
  FileText,
  IndianRupee,
  Clock,
  CheckCircle2,
  Plus,
  List,
  Search,
  Settings as SettingsIcon,
  SlidersHorizontal,
  PenTool,
  ArrowRight,
} from 'lucide-react-native';
import type { Bill, Settings } from '../lib/types';
import { fmt } from '../lib/calc';
import { COLORS, sharedStyles } from './ui';

interface Props {
  bills: Bill[];
  settings: Settings;
  onNewBill: () => void;
  onViewBills: () => void;
  onSearchBills: () => void;
  onOpenSettings: () => void;
  onOpenRates: () => void;
  onOpenSignature: () => void;
  onOpenBill: (bill: Bill) => void;
}

export default function Dashboard({
  bills,
  settings,
  onNewBill,
  onViewBills,
  onSearchBills,
  onOpenSettings,
  onOpenRates,
  onOpenSignature,
  onOpenBill,
}: Props) {
  const totalRevenue = bills.reduce((s, b) => s + b.payment.received, 0);
  const pending = bills.reduce((s, b) => s + b.payment.balance, 0);
  const paidCount = bills.filter((b) => b.payment.balance <= 0.009).length;
  const recent = bills.slice(0, 5);

  const stats = [
    { label: 'Total Bills', value: String(bills.length), icon: <FileText size={20} color="#fff" />, bg: COLORS.navy700 },
    { label: 'Total Revenue', value: `₹${fmt(totalRevenue)}`, icon: <IndianRupee size={20} color="#fff" />, bg: '#059669' },
    { label: 'Pending Payments', value: `₹${fmt(pending)}`, icon: <Clock size={20} color="#fff" />, bg: '#d97706' },
    { label: 'Paid Bills', value: String(paidCount), icon: <CheckCircle2 size={20} color={COLORS.navy900} />, bg: COLORS.gold500 },
  ];

  const actions = [
    { label: 'Create New Bill', desc: 'Generate a new travel bill', icon: <Plus size={20} color="#fff" />, onClick: onNewBill, primary: true },
    { label: 'View All Bills', desc: 'Browse and manage bills', icon: <List size={20} color={COLORS.navy700} />, onClick: onViewBills },
    { label: 'Search Bills', desc: 'Find bills quickly', icon: <Search size={20} color={COLORS.navy700} />, onClick: onSearchBills },
    { label: 'Company Settings', desc: 'Business profile and logo', icon: <SettingsIcon size={20} color={COLORS.navy700} />, onClick: onOpenSettings },
    { label: 'Rate Settings', desc: 'Packages, GST and terms', icon: <SlidersHorizontal size={20} color={COLORS.navy700} />, onClick: onOpenRates },
    { label: 'Signature Settings', desc: 'Upload proprietor signature', icon: <PenTool size={20} color={COLORS.navy700} />, onClick: onOpenSignature },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.heroKicker}>WELCOME BACK</Text>
        <Text style={styles.heroTitle}>{settings.company.name}</Text>
        <Text style={styles.heroSub}>
          Offline-first billing desk for vehicle travel bills, GST invoices and payment tracking.
        </Text>
        <View style={styles.goldBar} />
      </View>

      <View style={styles.statsGrid}>
        {stats.map((s) => (
          <View key={s.label} style={[sharedStyles.card, styles.statCard]}>
            <View style={[styles.statIcon, { backgroundColor: s.bg }]}>{s.icon}</View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>{s.label}</Text>
              <Text style={styles.statVal} numberOfLines={1}>{s.value}</Text>
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.sectionHeading}>Quick Actions</Text>
      <View style={styles.actionsList}>
        {actions.map((a) => (
          <TouchableOpacity
            key={a.label}
            onPress={a.onClick}
            activeOpacity={0.85}
            style={[
              styles.actionCard,
              a.primary ? styles.actionCardPrimary : sharedStyles.card,
            ]}
          >
            <View style={[styles.actionIcon, a.primary ? { backgroundColor: COLORS.navy700 } : { backgroundColor: COLORS.navy50 }]}>
              {a.icon}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionLabel, a.primary && { color: COLORS.navy900 }]}>{a.label}</Text>
              <Text style={[styles.actionDesc, a.primary && { color: COLORS.navy800 }]}>{a.desc}</Text>
            </View>
            <ArrowRight size={18} color={a.primary ? COLORS.navy800 : COLORS.slate400} />
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionHeading}>Recent Bills</Text>
      {recent.length === 0 ? (
        <View style={[sharedStyles.card, styles.emptyCard]}>
          <FileText size={38} color={COLORS.slate300} />
          <Text style={styles.emptyTitle}>No bills yet</Text>
          <Text style={styles.emptyDesc}>Create your first bill to see it here.</Text>
          <TouchableOpacity style={sharedStyles.btnPrimary} onPress={onNewBill}>
            <Plus size={18} color="#fff" />
            <Text style={sharedStyles.btnPrimaryText}>Create New Bill</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[sharedStyles.card, { padding: 0, overflow: 'hidden' }]}>
          {recent.map((b, idx) => {
            const isPaid = b.payment.balance <= 0.009;
            const isPart = !isPaid && b.payment.received > 0;
            return (
              <TouchableOpacity
                key={b.id}
                onPress={() => onOpenBill(b)}
                style={[styles.recentRow, idx < recent.length - 1 && styles.recentBorder]}
              >
                <View style={styles.recentIcon}>
                  <FileText size={16} color={COLORS.navy700} />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.recentTitle} numberOfLines={1}>
                    {b.billNumber} - {b.partyName || 'Walk-in customer'}
                  </Text>
                  <Text style={styles.recentSub} numberOfLines={1}>
                    {b.billDate} • {b.vehicleNumber || b.vehicleType || 'No vehicle'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.recentAmt}>₹{fmt(b.netAmount)}</Text>
                  <Text
                    style={[
                      styles.recentStatus,
                      { color: isPaid ? COLORS.emerald700 : isPart ? COLORS.amber700 : COLORS.red600 },
                    ]}
                  >
                    {isPaid ? 'Paid' : isPart ? 'Partially Paid' : 'Pending'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  hero: {
    backgroundColor: COLORS.navy700,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    overflow: 'hidden',
  },
  heroKicker: { color: COLORS.gold300, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginBottom: 4 },
  heroTitle: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  heroSub: { color: COLORS.navy100, fontSize: 13, marginTop: 6, lineHeight: 18 },
  goldBar: { height: 3, backgroundColor: COLORS.gold500, borderRadius: 2, marginTop: 14, width: 64 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 6 },
  statCard: { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  statIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statLabel: { fontSize: 10, fontWeight: '700', color: COLORS.slate500, textTransform: 'uppercase' },
  statVal: { fontSize: 16, fontWeight: '800', color: COLORS.navy700, marginTop: 2 },
  sectionHeading: { fontSize: 16, fontWeight: '800', color: COLORS.navy700, marginBottom: 10, marginTop: 4 },
  actionsList: { marginBottom: 10 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
  },
  actionCardPrimary: {
    backgroundColor: COLORS.gold500,
    elevation: 2,
  },
  actionIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 15, fontWeight: '700', color: COLORS.slate800 },
  actionDesc: { fontSize: 12, color: COLORS.slate500, marginTop: 1 },
  emptyCard: { alignItems: 'center', paddingVertical: 28 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.slate600, marginTop: 10 },
  emptyDesc: { fontSize: 13, color: COLORS.slate400, marginBottom: 16, marginTop: 2 },
  recentRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  recentBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.slate100 },
  recentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.navy50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: { fontSize: 14, fontWeight: '700', color: COLORS.slate800 },
  recentSub: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  recentAmt: { fontSize: 14, fontWeight: '800', color: COLORS.navy700 },
  recentStatus: { fontSize: 11, fontWeight: '700', marginTop: 2 },
});
