import type { Bill, BillInput, PackageType } from './types';

export function num(v: string | number | undefined | null): number {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (!v) return 0;
  const n = parseFloat(String(v).replace(/,/g, ''));
  return isFinite(n) ? n : 0;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function fmt(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export interface ComputedTotals {
  localTotal: number;
  localExtraHoursAmount: number;
  localExtraKmsAmount: number;
  outstationBaseAmount: number;
  outstationTotalKms: number;
  outstationExtraAmount: number;
  outstationTotal: number;
  mumbaiExtraKmsAmount: number;
  mumbaiDriverAllowance: number;
  mumbaiLateNightAmount: number;
  mumbaiTotal: number;
  additionalTotal: number;
  packageTotal: number;
  subtotal: number;
  taxable: number;
  cgst: number;
  sgst: number;
  netAmount: number;
  amountReceived: number;
  balance: number;
  totalKms: number;
  totalHours: number;
}

export function computeTotals(input: BillInput): ComputedTotals {
  const pt = input.packageType;

  const localExtraHoursAmount = round2(num(input.local.extraHours) * num(input.local.extraHourRate));
  const localExtraKmsAmount = round2(num(input.local.extraKms) * num(input.local.extraKmRate));
  const localTotal =
    pt === 'local' ? round2(num(input.local.minCharges) + localExtraHoursAmount + localExtraKmsAmount) : 0;

  const outstationTotalKms = round2(num(input.outstation.minAvgKms) * num(input.outstation.days));
  const outstationBaseAmount = round2(outstationTotalKms * num(input.outstation.ratePerKm));
  const outstationExtraAmount = round2(num(input.outstation.extraKms) * num(input.outstation.extraKmRate));
  const outstationTotal =
    pt === 'outstation' ? round2(outstationBaseAmount + outstationExtraAmount) : 0;

  const mumbaiExtraKmsAmount = round2(num(input.mumbai.extraKms) * num(input.mumbai.extraKmRate));
  const mumbaiDriverAllowance = round2(num(input.mumbai.driverAllowancePerDay) * num(input.mumbai.days));
  const mumbaiLateNightAmount = round2(num(input.mumbai.lateNightRate) * num(input.mumbai.nights));
  const mumbaiTotal =
    pt === 'mumbai'
      ? round2(num(input.mumbai.lumpSum) + mumbaiExtraKmsAmount + mumbaiDriverAllowance + mumbaiLateNightAmount)
      : 0;

  const additionalTotal =
    pt === 'local' || pt === 'outstation' || pt === 'mumbai'
      ? round2(
          num(input.additional.toll) +
            num(input.additional.da) +
            num(input.additional.permit) +
            num(input.additional.parking) +
            num(input.additional.other),
        )
      : 0;

  const packageTotal = round2(localTotal + outstationTotal + mumbaiTotal);
  const subtotal = round2(packageTotal + additionalTotal);
  const discount = Math.max(0, num(input.discount));
  const taxable = Math.max(0, round2(subtotal - discount));
  const gstApplies = input.gstEnabled;
  const cgst = gstApplies ? round2((taxable * num(input.cgstPercent)) / 100) : 0;
  const sgst = gstApplies ? round2((taxable * num(input.sgstPercent)) / 100) : 0;
  const advance = Math.max(0, num(input.advance));
  const netAmount = Math.max(0, round2(taxable + cgst + sgst - advance));
  const amountReceived = Math.min(netAmount, Math.max(0, num(input.amountReceived)));
  const balance = round2(netAmount - amountReceived);

  const totalKms = Math.max(0, num(input.closeKms) - num(input.startKms));
  const totalHours = hoursBetween(input.startTime, input.closeTime);

  return {
    localTotal,
    localExtraHoursAmount,
    localExtraKmsAmount,
    outstationBaseAmount,
    outstationTotalKms,
    outstationExtraAmount,
    outstationTotal,
    mumbaiExtraKmsAmount,
    mumbaiDriverAllowance,
    mumbaiLateNightAmount,
    mumbaiTotal,
    additionalTotal,
    packageTotal,
    subtotal,
    taxable,
    cgst,
    sgst,
    netAmount,
    amountReceived,
    balance,
    totalKms,
    totalHours,
  };
}

export function hoursBetween(start: string, close: string): number {
  if (!start || !close) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [ch, cm] = close.split(':').map(Number);
  if (isNaN(sh) || isNaN(ch)) return 0;
  let mins = ch * 60 + (cm || 0) - (sh * 60 + (sm || 0));
  if (mins < 0) mins += 24 * 60;
  return round2(mins / 60);
}

export function paymentStatus(netAmount: number, amountReceived: number): 'Paid' | 'Pending' | 'Partially Paid' {
  if (netAmount <= 0 || amountReceived >= netAmount - 0.009) return 'Paid';
  if (amountReceived > 0) return 'Partially Paid';
  return 'Pending';
}

export function billInputFromBill(b: Bill): BillInput {
  return {
    billNumber: b.billNumber,
    billDate: b.billDate,
    partyName: b.partyName,
    partyAddress: b.partyAddress,
    gstNumber: b.gstNumber,
    usedBy: b.usedBy,
    vehicleType: b.vehicleType,
    vehicleNumber: b.vehicleNumber,
    driverName: b.driverName,
    journeyFrom: b.journeyFrom,
    journeyTo: b.journeyTo,
    journeyPeriod: b.journeyPeriod,
    startDate: b.startDate,
    closeDate: b.closeDate,
    startKms: b.startKms ? String(b.startKms) : '',
    closeKms: b.closeKms ? String(b.closeKms) : '',
    startTime: b.startTime,
    closeTime: b.closeTime,
    days: b.days ? String(b.days) : '',
    packageType: b.packageType,
    gstEnabled: b.gstEnabled,
    local: {
      minCharges: b.local.minCharges ? String(b.local.minCharges) : '',
      extraHours: b.local.extraHours ? String(b.local.extraHours) : '',
      extraHourRate: b.local.extraHourRate ? String(b.local.extraHourRate) : '',
      extraKms: b.local.extraKms ? String(b.local.extraKms) : '',
      extraKmRate: b.local.extraKmRate ? String(b.local.extraKmRate) : '',
    },
    outstation: {
      minAvgKms: b.outstation.minAvgKms ? String(b.outstation.minAvgKms) : '',
      ratePerKm: b.outstation.ratePerKm ? String(b.outstation.ratePerKm) : '',
      days: b.outstation.days ? String(b.outstation.days) : '',
      extraKms: b.outstation.extraKms ? String(b.outstation.extraKms) : '',
      extraKmRate: b.outstation.extraKmRate ? String(b.outstation.extraKmRate) : '',
    },
    mumbai: {
      lumpSum: b.mumbai.lumpSum ? String(b.mumbai.lumpSum) : '',
      extraKms: b.mumbai.extraKms ? String(b.mumbai.extraKms) : '',
      extraKmRate: b.mumbai.extraKmRate ? String(b.mumbai.extraKmRate) : '',
      driverAllowancePerDay: b.mumbai.driverAllowancePerDay ? String(b.mumbai.driverAllowancePerDay) : '',
      days: b.mumbai.days ? String(b.mumbai.days) : '',
      lateNightRate: b.mumbai.lateNightRate ? String(b.mumbai.lateNightRate) : '',
      nights: b.mumbai.nights ? String(b.mumbai.nights) : '',
    },
    additional: {
      toll: b.additional.toll ? String(b.additional.toll) : '',
      da: b.additional.da ? String(b.additional.da) : '',
      permit: b.additional.permit ? String(b.additional.permit) : '',
      parking: b.additional.parking ? String(b.additional.parking) : '',
      other: b.additional.other ? String(b.additional.other) : '',
    },
    discount: b.discount ? String(b.discount) : '',
    advance: b.advance ? String(b.advance) : '',
    cgstPercent: String(b.cgstPercent),
    sgstPercent: String(b.sgstPercent),
    amountReceived: b.payment.received ? String(b.payment.received) : '',
    paymentDate: b.payment.paymentDate,
  };
}

export function billFromInput(input: BillInput, id: string, createdAt: string): Bill {
  const t = computeTotals(input);
  const now = new Date().toISOString();
  return {
    id,
    billNumber: input.billNumber,
    billDate: input.billDate,
    partyName: input.partyName,
    partyAddress: input.partyAddress,
    gstNumber: input.gstNumber,
    usedBy: input.usedBy,
    vehicleType: input.vehicleType,
    vehicleNumber: input.vehicleNumber,
    driverName: input.driverName,
    journeyFrom: input.journeyFrom,
    journeyTo: input.journeyTo,
    journeyPeriod: input.journeyPeriod,
    startDate: input.startDate,
    closeDate: input.closeDate,
    startKms: num(input.startKms),
    closeKms: num(input.closeKms),
    totalKms: t.totalKms,
    startTime: input.startTime,
    closeTime: input.closeTime,
    totalHours: t.totalHours,
    days: num(input.days),
    packageType: input.packageType,
    gstEnabled: input.gstEnabled,
    local: {
      minCharges: num(input.local.minCharges),
      extraHours: num(input.local.extraHours),
      extraHourRate: num(input.local.extraHourRate),
      extraKms: num(input.local.extraKms),
      extraKmRate: num(input.local.extraKmRate),
    },
    outstation: {
      minAvgKms: num(input.outstation.minAvgKms),
      ratePerKm: num(input.outstation.ratePerKm),
      days: num(input.outstation.days),
      extraKms: num(input.outstation.extraKms),
      extraKmRate: num(input.outstation.extraKmRate),
    },
    mumbai: {
      lumpSum: num(input.mumbai.lumpSum),
      extraKms: num(input.mumbai.extraKms),
      extraKmRate: num(input.mumbai.extraKmRate),
      driverAllowancePerDay: num(input.mumbai.driverAllowancePerDay),
      days: num(input.mumbai.days),
      lateNightRate: num(input.mumbai.lateNightRate),
      nights: num(input.mumbai.nights),
    },
    additional: {
      toll: num(input.additional.toll),
      da: num(input.additional.da),
      permit: num(input.additional.permit),
      parking: num(input.additional.parking),
      other: num(input.additional.other),
    },
    discount: num(input.discount),
    advance: num(input.advance),
    cgstPercent: num(input.cgstPercent),
    sgstPercent: num(input.sgstPercent),
    packageTotal: t.packageTotal,
    subtotal: t.subtotal,
    taxable: t.taxable,
    cgst: t.cgst,
    sgst: t.sgst,
    netAmount: t.netAmount,
    payment: {
      total: t.netAmount,
      advance: num(input.advance),
      received: t.amountReceived,
      balance: t.balance,
      paymentDate: input.paymentDate,
    },
    createdAt,
    updatedAt: now,
  };
}

export const PACKAGE_LABELS: Record<PackageType, string> = {
  local: 'Local Package / Pune / Mumbai Airport Drop & Pick Up',
  outstation: 'Outstation Package / One Day 300 Kms Package',
  mumbai: 'Mumbai Drop & Pick Up Package',
};
