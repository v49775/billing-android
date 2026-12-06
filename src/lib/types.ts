export interface CompanyInfo {
  name: string;
  address: string;
  mobile1: string;
  mobile2: string;
  email: string;
  website: string;
  gstin: string;
  pan: string;
  sac: string;
}

export interface DefaultRates {
  cgstPercent: number;
  sgstPercent: number;
  gstEnabled: boolean;
  billPrefix: string;
  localMinCharges: number;
  localExtraHourRate: number;
  localExtraKmRate: number;
  outstationMinKms: number;
  outstationRatePerKm: number;
  mumbaiLumpSum: number;
  mumbaiExtraKmRate: number;
  mumbaiDriverAllowance: number;
  mumbaiLateNightRate: number;
  terms: string;
}

export interface Settings {
  company: CompanyInfo;
  rates: DefaultRates;
  logo: string | null;
  signature: string | null;
  updatedAt?: string;
}

export type PackageType = 'local' | 'outstation' | 'mumbai';

export interface LocalPackage {
  minCharges: number;
  extraHours: number;
  extraHourRate: number;
  extraKms: number;
  extraKmRate: number;
}

export interface OutstationPackage {
  minAvgKms: number;
  ratePerKm: number;
  days: number;
  extraKms: number;
  extraKmRate: number;
}

export interface MumbaiPackage {
  lumpSum: number;
  extraKms: number;
  extraKmRate: number;
  driverAllowancePerDay: number;
  days: number;
  lateNightRate: number;
  nights: number;
}

export interface AdditionalCharges {
  toll: number;
  da: number;
  permit: number;
  parking: number;
  other: number;
}

export interface PaymentInfo {
  total: number;
  advance: number;
  received: number;
  balance: number;
  paymentDate: string;
}

export interface Bill {
  id: string;
  billNumber: string;
  billDate: string;
  partyName: string;
  partyAddress: string;
  gstNumber: string;
  usedBy: string;
  vehicleType: string;
  vehicleNumber: string;
  driverName: string;
  journeyFrom: string;
  journeyTo: string;
  journeyPeriod: string;
  startDate: string;
  closeDate: string;
  startKms: number;
  closeKms: number;
  totalKms: number;
  startTime: string;
  closeTime: string;
  totalHours: number;
  days: number;
  packageType: PackageType;
  gstEnabled: boolean;
  local: LocalPackage;
  outstation: OutstationPackage;
  mumbai: MumbaiPackage;
  additional: AdditionalCharges;
  discount: number;
  advance: number;
  cgstPercent: number;
  sgstPercent: number;
  packageTotal: number;
  subtotal: number;
  taxable: number;
  cgst: number;
  sgst: number;
  netAmount: number;
  payment: PaymentInfo;
  createdAt: string;
  updatedAt: string;
}

export interface BillInput {
  billNumber: string;
  billDate: string;
  partyName: string;
  partyAddress: string;
  gstNumber: string;
  usedBy: string;
  vehicleType: string;
  vehicleNumber: string;
  driverName: string;
  journeyFrom: string;
  journeyTo: string;
  journeyPeriod: string;
  startDate: string;
  closeDate: string;
  startKms: string;
  closeKms: string;
  startTime: string;
  closeTime: string;
  days: string;
  packageType: PackageType;
  gstEnabled: boolean;
  local: { minCharges: string; extraHours: string; extraHourRate: string; extraKms: string; extraKmRate: string };
  outstation: { minAvgKms: string; ratePerKm: string; days: string; extraKms: string; extraKmRate: string };
  mumbai: { lumpSum: string; extraKms: string; extraKmRate: string; driverAllowancePerDay: string; days: string; lateNightRate: string; nights: string };
  additional: { toll: string; da: string; permit: string; parking: string; other: string };
  discount: string;
  advance: string;
  cgstPercent: string;
  sgstPercent: string;
  amountReceived: string;
  paymentDate: string;
}

export const DEFAULT_SETTINGS: Settings = {
  company: {
    name: 'SHIVNERI TOURS AND TRAVELS',
    address:
      'Shop No. 18 Vaishnavi Empire, Opp 6th Sense Society, Nr Katraj Dairy , Pune,Maharashtra - 411046',
    mobile1: '9850017763',
    mobile2: '8390895544',
    email: 'shivneritravels80@gmail.com',
    website: 'www.shivneritravels.in , www.shivneritravels.com',
    gstin: '27ANCPA2593F1ZA',
    pan: 'ANCPA2593F',
    sac: '996412',
  },
  rates: {
    cgstPercent: 2.5,
    sgstPercent: 2.5,
    gstEnabled: true,
    billPrefix: 'STT',
    localMinCharges: 3500,
    localExtraHourRate: 250,
    localExtraKmRate: 20,
    outstationMinKms: 300,
    outstationRatePerKm: 18,
    mumbaiLumpSum: 2500,
    mumbaiExtraKmRate: 20,
    mumbaiDriverAllowance: 300,
    mumbaiLateNightRate: 200,
    terms: [
      '1) Hirer is requested to complete this portion to ensure correct billing.',
      '2) Timing & distance will be covered from office to office.',
      "3) Goods left over in the car at custmore's risk.",
      '4) All bills are payble within 8 days from receipt of this bill.',
      '6) Subject To Pune Jurisediction only. I confirm the use of car as above & agree to the Hiring charges.',
      '7) Insurance of passenger is not insured in the Quoted Rate.',
      '8) Vehicles are insured against accident or damage caused.',
    ].join('\n'),
  },
  logo: null,
  signature: null,
};

export function emptyBillInput(billNumber: string, defaults: DefaultRates): BillInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    billNumber,
    billDate: today,
    partyName: '',
    partyAddress: '',
    gstNumber: '',
    usedBy: '',
    vehicleType: '',
    vehicleNumber: '',
    driverName: '',
    journeyFrom: '',
    journeyTo: '',
    journeyPeriod: '',
    startDate: today,
    closeDate: today,
    startKms: '',
    closeKms: '',
    startTime: '',
    closeTime: '',
    days: '1',
    packageType: 'local',
    gstEnabled: defaults.gstEnabled,
    local: {
      minCharges: String(defaults.localMinCharges),
      extraHours: '',
      extraHourRate: String(defaults.localExtraHourRate),
      extraKms: '',
      extraKmRate: String(defaults.localExtraKmRate),
    },
    outstation: {
      minAvgKms: String(defaults.outstationMinKms),
      ratePerKm: String(defaults.outstationRatePerKm),
      days: '1',
      extraKms: '',
      extraKmRate: '',
    },
    mumbai: {
      lumpSum: String(defaults.mumbaiLumpSum),
      extraKms: '',
      extraKmRate: String(defaults.mumbaiExtraKmRate),
      driverAllowancePerDay: String(defaults.mumbaiDriverAllowance),
      days: '1',
      lateNightRate: String(defaults.mumbaiLateNightRate),
      nights: '',
    },
    additional: { toll: '', da: '', permit: '', parking: '', other: '' },
    discount: '',
    advance: '',
    cgstPercent: String(defaults.cgstPercent),
    sgstPercent: String(defaults.sgstPercent),
    amountReceived: '',
    paymentDate: today,
  };
}
