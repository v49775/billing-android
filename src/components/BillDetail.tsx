import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { FileDown, Pencil, Printer, Trash2, Mail, MessageCircle } from 'lucide-react-native';
import type { Bill, Settings } from '../lib/types';
import { amountInWords } from '../lib/words';
import { printBillPdf, shareBillPdf } from '../lib/pdf';
import { COLORS, Modal, sharedStyles } from './ui';
import { statusColors, statusOf } from './BillsList';

interface Props {
  bill: Bill | null;
  settings: Settings;
  onClose: () => void;
  onEdit: (b: Bill) => void;
  onDelete: (b: Bill) => void;
}

function fmtDateDots(d: string): string {
  if (!d) return '';
  const parts = d.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return d;
}

function fmtNum(n: number | undefined | null): string {
  if (!n || n === 0) return '';
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

function fmtNumZero(n: number | undefined | null): string {
  if (!n || n === 0) return '0';
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

export default function BillDetail({ bill, settings, onClose, onEdit, onDelete }: Props) {
  if (!bill) return null;
  const st = statusOf(bill);
  const badge = statusColors(st);
  const c = settings.company;
  const pt = bill.packageType;

  const isLocal = pt === 'local';
  const isOut = pt === 'outstation';
  const isMum = pt === 'mumbai';

  const tollDaPermit = (bill.additional.toll || 0) + (bill.additional.da || 0) + (bill.additional.permit || 0);
  const parkingOther = (bill.additional.parking || 0) + (bill.additional.other || 0);
  const lessAdvDisc = (bill.advance || 0) + (bill.discount || 0);

  return (
    <Modal open={!!bill} onClose={onClose} title={`Bill Preview - ${bill.billNumber}`}>
      <View style={styles.statusTopBar}>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.text }]}>{st}</Text>
        </View>
        <Text style={styles.dueText}>
          Net: ₹{fmtNumZero(bill.netAmount)} | Due: ₹{fmtNumZero(bill.payment.balance)}
        </Text>
      </View>

      <View style={styles.invoiceSheet}>
        <View style={styles.invHeader}>
          <View style={styles.brandRow}>
            {settings.logo ? (
              <Image source={{ uri: settings.logo }} style={styles.invLogo} resizeMode="contain" />
            ) : null}
            <Text style={styles.invTitle}>{c.name}</Text>
          </View>
          <Text style={styles.invAddr}>Address : {c.address}</Text>
          <Text style={styles.invAddr}>Mobile. No. : {c.mobile1} , {c.mobile2}</Text>
          <View style={styles.invLinks}>
            <Text style={styles.invLinkText}>E-mail : {c.email}</Text>
            <Text style={styles.invLinkText}>Web site: {c.website}</Text>
          </View>
        </View>

        <GridRow cols={[
          { text: 'Bill. No. :', bold: true, flex: 1.1 },
          { text: bill.billNumber, bold: true, flex: 1.9 },
          { text: 'Date :', bold: true, flex: 1.1 },
          { text: fmtDateDots(bill.billDate), bold: true, flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'Name of party :', bold: true, flex: 1.1 },
          { text: bill.partyName, bold: true, flex: 1.9 },
          { text: 'Vehicle Type :', bold: true, flex: 1.1 },
          { text: bill.vehicleType, bold: true, flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'Address :', bold: true, flex: 1.1 },
          { text: bill.partyAddress, bold: true, flex: 1.9 },
          { text: 'Vehicle No:', bold: true, flex: 1.1 },
          { text: bill.vehicleNumber, bold: true, flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'GST No :', bold: true, flex: 1.1 },
          { text: bill.gstNumber, bold: true, flex: 1.9 },
          { text: '', flex: 1.1 },
          { text: '', flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'Used by :', bold: true, flex: 1.1 },
          { text: bill.usedBy, bold: true, flex: 1.9 },
          { text: 'Driver Name :', bold: true, flex: 1.1 },
          { text: bill.driverName, bold: true, flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'Journy From :', bold: true, flex: 1.1 },
          { text: bill.journeyFrom, bold: true, flex: 1.9 },
          { text: 'Journy Period :', bold: true, flex: 1.1 },
          { text: bill.journeyPeriod || fmtDateDots(bill.startDate), bold: true, flex: 1.4 },
        ]} />

        <SecBar title="USAGE" />
        <GridRow cols={[
          { text: 'Closing :', bold: true, flex: 1.2 },
          { text: bill.closeKms ? `${bill.closeKms} Kms.` : 'Kms.', bold: true, align: 'right', flex: 1.3 },
          { text: 'Hrs/Day', bold: true, align: 'center', flex: 1 },
          { text: bill.closeTime || '-', bold: true, align: 'center', flex: 1.1 },
          { text: `Date: ${fmtDateDots(bill.closeDate)}`, bold: true, flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'Starting :', bold: true, flex: 1.2 },
          { text: bill.startKms ? `${bill.startKms} Kms.` : 'Kms.', bold: true, align: 'right', flex: 1.3 },
          { text: 'Hrs/Day', bold: true, align: 'center', flex: 1 },
          { text: bill.startTime || '-', bold: true, align: 'center', flex: 1.1 },
          { text: `Date: ${fmtDateDots(bill.startDate)}`, bold: true, flex: 1.4 },
        ]} />
        <GridRow cols={[
          { text: 'Total :', bold: true, flex: 1.2 },
          { text: bill.totalKms ? `${bill.totalKms} Kms.` : 'Kms.', bold: true, align: 'right', flex: 1.3 },
          { text: 'Hrs/Day', bold: true, align: 'center', flex: 1 },
          { text: fmtNum(bill.totalHours), bold: true, align: 'center', flex: 1.1 },
          { text: `Days : ${bill.days || ''}`, bold: true, flex: 1.4 },
        ]} />

        <SecBar title="1) LOCAL PACKAGE/PUNE/MUMBAI AIR DROP &PICK UP" />
        <GridRow cols={[
          { text: 'Min. Charges for 8 Hrs & 80 Kms.', bold: true, flex: 2.6 },
          { text: 'Rs.', bold: true, align: 'center', flex: 0.9 },
          { text: isLocal ? fmtNum(bill.local.minCharges) : '', bold: true, align: 'center', flex: 1.2 },
          { text: isLocal ? fmtNum(bill.local.minCharges) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'Extra Hours. (Waiting)', bold: true, flex: 2 },
          { text: isLocal && bill.local.extraHours ? fmtNum(bill.local.extraHours) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Hrs @ Rs', bold: true, align: 'center', flex: 0.9 },
          { text: isLocal && bill.local.extraHours ? `${fmtNum(bill.local.extraHourRate)} Per Hr` : 'Per Hour', bold: true, align: 'center', flex: 1.2 },
          { text: isLocal && bill.local.extraHours ? fmtNum(bill.local.extraHours * bill.local.extraHourRate) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'Extra Kms.', bold: true, flex: 2 },
          { text: isLocal && bill.local.extraKms ? fmtNum(bill.local.extraKms) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Kms @ Rs', bold: true, align: 'center', flex: 0.9 },
          { text: isLocal && bill.local.extraKms ? `${fmtNum(bill.local.extraKmRate)} Per km` : 'Per km.', bold: true, align: 'center', flex: 1.2 },
          { text: isLocal && bill.local.extraKms ? fmtNum(bill.local.extraKms * bill.local.extraKmRate) : '', bold: true, align: 'right', flex: 1 },
        ]} />

        <SecBar title="2) OUTSTATION PACKAGE/ONE DAY 300KM PACKAGE:" />
        <GridRow cols={[
          { text: 'Minimum average running', bold: true, flex: 2 },
          { text: isOut ? fmtNum(bill.outstation.minAvgKms) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Kms. X', bold: true, align: 'center', flex: 0.9 },
          { text: isOut ? `RS.${bill.outstation.ratePerKm} (${bill.outstation.days}d)` : 'RS. No. of days', bold: true, align: 'center', flex: 1.2 },
          { text: isOut ? fmtNum(bill.outstation.minAvgKms * bill.outstation.days * bill.outstation.ratePerKm) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'Total Running', bold: true, flex: 2 },
          { text: isOut ? fmtNum(bill.outstation.minAvgKms * bill.outstation.days + bill.outstation.extraKms) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Kms Rs.', bold: true, align: 'center', flex: 0.9 },
          { text: isOut && bill.outstation.extraKms ? `RS. ${bill.outstation.extraKmRate}` : 'RS.', bold: true, align: 'center', flex: 1.2 },
          { text: isOut && bill.outstation.extraKms ? fmtNum(bill.outstation.extraKms * bill.outstation.extraKmRate) : '', bold: true, align: 'right', flex: 1 },
        ]} />

        <SecBar title="3) MUMBAI DROP & PICK UP PACKAGE :" />
        <GridRow cols={[
          { text: 'Lump sum fix amount up to', bold: true, flex: 2.6 },
          { text: 'Kms Rs.', bold: true, align: 'center', flex: 0.9 },
          { text: isMum ? fmtNum(bill.mumbai.lumpSum) : '', bold: true, align: 'center', flex: 1.2 },
          { text: isMum ? fmtNum(bill.mumbai.lumpSum) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'Extra Kms.', bold: true, flex: 2 },
          { text: isMum && bill.mumbai.extraKms ? fmtNum(bill.mumbai.extraKms) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Kms. @ Rs.', bold: true, align: 'center', flex: 0.9 },
          { text: isMum && bill.mumbai.extraKms ? `${bill.mumbai.extraKmRate} Per Km` : 'Per Km.', bold: true, align: 'center', flex: 1.2 },
          { text: isMum && bill.mumbai.extraKms ? fmtNum(bill.mumbai.extraKms * bill.mumbai.extraKmRate) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'Driver Allownce.', bold: true, flex: 2 },
          { text: isMum && bill.mumbai.days && bill.mumbai.driverAllowancePerDay ? fmtNum(bill.mumbai.days) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Days @ Rs', bold: true, align: 'center', flex: 0.9 },
          { text: isMum && bill.mumbai.days && bill.mumbai.driverAllowancePerDay ? `${bill.mumbai.driverAllowancePerDay} Per Day` : 'Per Day', bold: true, align: 'center', flex: 1.2 },
          { text: isMum && bill.mumbai.days && bill.mumbai.driverAllowancePerDay ? fmtNum(bill.mumbai.days * bill.mumbai.driverAllowancePerDay) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'Late Night Charges', bold: true, flex: 2 },
          { text: isMum && bill.mumbai.nights ? fmtNum(bill.mumbai.nights) : '', bold: true, align: 'center', flex: 0.6 },
          { text: 'Night @ Rs.', bold: true, align: 'center', flex: 0.9 },
          { text: isMum && bill.mumbai.nights ? `${bill.mumbai.lateNightRate} Per Night` : 'Per Night', bold: true, align: 'center', flex: 1.2 },
          { text: isMum && bill.mumbai.nights ? fmtNum(bill.mumbai.nights * bill.mumbai.lateNightRate) : '', bold: true, align: 'right', flex: 1 },
        ]} />

        <GridRow cols={[
          { text: `RUPEES IN WORDS - ${amountInWords(bill.netAmount)}`, bold: true, flex: 3.8 },
          { text: 'Total Amount', bold: true, flex: 0.9 },
          { text: fmtNumZero(bill.packageTotal), bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: 'SUBJECT TO PUNE JURISDICTION.', bold: true, align: 'center', flex: 2.6 },
          { text: 'Toll taxes, DA, permit charges', bold: true, flex: 2.1 },
          { text: fmtNumZero(tollDaPermit), bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: `GSTN : ${c.gstin}`, bold: true, flex: 1.4 },
          { text: `Pan No. : ${c.pan}`, bold: true, flex: 1.2 },
          { text: 'Parking charges', bold: true, flex: 2.1 },
          { text: parkingOther ? fmtNumZero(parkingOther) : '', bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: `SAC NO. : ${c.sac}`, bold: true, flex: 2.6 },
          { text: 'Total', bold: true, flex: 2.1 },
          { text: fmtNumZero(bill.subtotal), bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: '', flex: 2.6 },
          { text: `CGST ${bill.gstEnabled ? `${bill.cgstPercent}%` : '0%'}`, bold: true, flex: 2.1 },
          { text: fmtNumZero(bill.cgst), bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: '', flex: 2.6 },
          { text: `SGST ${bill.gstEnabled ? `${bill.sgstPercent}%` : '0%'}`, bold: true, flex: 2.1 },
          { text: fmtNumZero(bill.sgst), bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: '', flex: 2.6 },
          { text: '(-) Less Advance / Discount', bold: true, flex: 2.1 },
          { text: fmtNumZero(lessAdvDisc), bold: true, align: 'right', flex: 1 },
        ]} />
        <GridRow cols={[
          { text: '', flex: 2.6 },
          { text: 'Net Balance Amount', bold: true, flex: 2.1 },
          { text: fmtNumZero(bill.netAmount), bold: true, align: 'right', flex: 1 },
        ]} />

        <View style={styles.termsBlock}>
          <Text style={styles.termsHdr}>TERMS AND CONDITIONS:-</Text>
          <Text style={styles.termsBody}>{settings.rates.terms}</Text>
          <View style={styles.sigBlock}>
            <Text style={styles.sigFirm}>Shivneri Tours &amp; Travels</Text>
            {settings.signature ? (
              <Image source={{ uri: settings.signature }} style={styles.sigImg} resizeMode="contain" />
            ) : null}
            <Text style={styles.sigProp}>Proprietor</Text>
            <Text style={styles.sigRed}>SHIVNERI TOURS AND TRAVELS</Text>
          </View>
        </View>
      </View>

      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={[sharedStyles.btnPrimary, styles.actionBtn]}
          onPress={() => shareBillPdf(bill, settings, `Export Bill ${bill.billNumber} PDF`)}
        >
          <FileDown size={16} color="#fff" />
          <Text style={sharedStyles.btnPrimaryText}>Export / Share PDF</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[sharedStyles.btnOutline, styles.actionBtn]}
          onPress={() => printBillPdf(bill, settings)}
        >
          <Printer size={16} color={COLORS.slate700} />
          <Text style={sharedStyles.btnOutlineText}>Print A4 Bill</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[sharedStyles.btnOutline, styles.actionBtn]}
          onPress={() => shareBillPdf(bill, settings, `Send ${bill.billNumber}.pdf via WhatsApp`)}
        >
          <MessageCircle size={16} color="#059669" />
          <Text style={sharedStyles.btnOutlineText}>WhatsApp PDF</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[sharedStyles.btnOutline, styles.actionBtn]}
          onPress={() => shareBillPdf(bill, settings, `Email ${bill.billNumber}.pdf`)}
        >
          <Mail size={16} color={COLORS.navy700} />
          <Text style={sharedStyles.btnOutlineText}>Email PDF</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[sharedStyles.btnGold, styles.actionBtn]} onPress={() => onEdit(bill)}>
          <Pencil size={16} color={COLORS.navy900} />
          <Text style={sharedStyles.btnGoldText}>Edit Bill</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[sharedStyles.btnDanger, styles.actionBtn]} onPress={() => onDelete(bill)}>
          <Trash2 size={16} color="#fff" />
          <Text style={sharedStyles.btnPrimaryText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

function SecBar({ title }: { title: string }) {
  return (
    <View style={styles.secBar}>
      <Text style={styles.secBarText}>{title}</Text>
    </View>
  );
}

function GridRow({
  cols,
}: {
  cols: { text: string; bold?: boolean; align?: 'left' | 'center' | 'right'; flex: number }[];
}) {
  return (
    <View style={styles.gRow}>
      {cols.map((col, i) => (
        <View
          key={i}
          style={[
            styles.gCell,
            { flex: col.flex },
            i === cols.length - 1 && { borderRightWidth: 0 },
          ]}
        >
          <Text
            style={[
              styles.gText,
              col.bold && { fontWeight: '700' },
              col.align === 'center' && { textAlign: 'center' },
              col.align === 'right' && { textAlign: 'right' },
            ]}
          >
            {col.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  statusTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '800' },
  dueText: { fontSize: 12.5, fontWeight: '800', color: COLORS.navy700 },
  invoiceSheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#000000',
    marginBottom: 16,
  },
  invHeader: {
    padding: 8,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  invLogo: { width: 36, height: 28 },
  invTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#b91c1c',
    textAlign: 'center',
  },
  invAddr: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
    marginTop: 2,
  },
  invLinks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 4,
  },
  invLinkText: { fontSize: 8.5, fontWeight: '700', color: '#000000', textDecorationLine: 'underline' },
  secBar: {
    backgroundColor: '#d9e1f2',
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  secBarText: { fontSize: 9.5, fontWeight: '800', color: '#000000' },
  gRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  gCell: {
    borderRightWidth: 1,
    borderRightColor: '#000000',
    paddingHorizontal: 4,
    paddingVertical: 3,
    justifyContent: 'center',
  },
  gText: { fontSize: 9, color: '#000000' },
  termsBlock: { padding: 7 },
  termsHdr: { fontSize: 9.5, fontWeight: '800', textDecorationLine: 'underline', marginBottom: 3, color: '#000' },
  termsBody: { fontSize: 8.5, color: '#000', lineHeight: 13 },
  sigBlock: { alignItems: 'flex-end', marginTop: 10 },
  sigFirm: { fontSize: 10.5, fontWeight: '800', color: '#1e293b' },
  sigImg: { width: 100, height: 36, marginVertical: 2 },
  sigProp: { fontSize: 9.5, fontWeight: '800', color: '#000' },
  sigRed: { fontSize: 10, fontWeight: '800', color: '#b91c1c', marginTop: 4 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  actionBtn: { width: '48%' },
});
