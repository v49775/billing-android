import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert } from 'react-native';
import type { Bill, Settings } from './types';
import { amountInWords } from './words';

function esc(str: string | number | undefined | null): string {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function fmtTime12(t: string): string {
  if (!t) return '';
  const [hStr, mStr] = t.split(':');
  const h = parseInt(hStr, 10);
  if (isNaN(h)) return t;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${(mStr || '00').padStart(2, '0')} ${ampm}`;
}

export function buildBillHtml(bill: Bill, settings: Settings): string {
  const c = settings.company;
  const pt = bill.packageType;

  const isLocal = pt === 'local';
  const localMin = isLocal ? fmtNum(bill.local.minCharges) : '';
  const localMinAmt = isLocal ? fmtNum(bill.local.minCharges) : '';
  const localExHrs = isLocal && bill.local.extraHours ? fmtNum(bill.local.extraHours) : '';
  const localExHrRate = isLocal && bill.local.extraHours ? fmtNum(bill.local.extraHourRate) : '';
  const localExHrAmt = isLocal && bill.local.extraHours ? fmtNum(bill.local.extraHours * bill.local.extraHourRate) : '';
  const localExKms = isLocal && bill.local.extraKms ? fmtNum(bill.local.extraKms) : '';
  const localExKmRate = isLocal && bill.local.extraKms ? fmtNum(bill.local.extraKmRate) : '';
  const localExKmAmt = isLocal && bill.local.extraKms ? fmtNum(bill.local.extraKms * bill.local.extraKmRate) : '';

  const isOut = pt === 'outstation';
  const outMinKms = isOut ? fmtNum(bill.outstation.minAvgKms) : '';
  const outRate = isOut ? fmtNum(bill.outstation.ratePerKm) : '';
  const outDays = isOut ? fmtNum(bill.outstation.days) : '';
  const outBaseAmt = isOut ? fmtNum(bill.outstation.minAvgKms * bill.outstation.days * bill.outstation.ratePerKm) : '';
  const outTotalKms = isOut ? fmtNum(bill.outstation.minAvgKms * bill.outstation.days + bill.outstation.extraKms) : '';
  const outExRate = isOut && bill.outstation.extraKms ? fmtNum(bill.outstation.extraKmRate) : '';
  const outExAmt = isOut && bill.outstation.extraKms ? fmtNum(bill.outstation.extraKms * bill.outstation.extraKmRate) : '';

  const isMum = pt === 'mumbai';
  const mumLump = isMum ? fmtNum(bill.mumbai.lumpSum) : '';
  const mumExKms = isMum && bill.mumbai.extraKms ? fmtNum(bill.mumbai.extraKms) : '';
  const mumExRate = isMum && bill.mumbai.extraKms ? fmtNum(bill.mumbai.extraKmRate) : '';
  const mumExAmt = isMum && bill.mumbai.extraKms ? fmtNum(bill.mumbai.extraKms * bill.mumbai.extraKmRate) : '';
  const mumDays = isMum && bill.mumbai.days && bill.mumbai.driverAllowancePerDay ? fmtNum(bill.mumbai.days) : '';
  const mumAllowRate = isMum && bill.mumbai.days && bill.mumbai.driverAllowancePerDay ? fmtNum(bill.mumbai.driverAllowancePerDay) : '';
  const mumAllowAmt = isMum && bill.mumbai.days && bill.mumbai.driverAllowancePerDay ? fmtNum(bill.mumbai.days * bill.mumbai.driverAllowancePerDay) : '';
  const mumNights = isMum && bill.mumbai.nights ? fmtNum(bill.mumbai.nights) : '';
  const mumNightRate = isMum && bill.mumbai.nights ? fmtNum(bill.mumbai.lateNightRate) : '';
  const mumNightAmt = isMum && bill.mumbai.nights ? fmtNum(bill.mumbai.nights * bill.mumbai.lateNightRate) : '';

  const tollDaPermit = (bill.additional.toll || 0) + (bill.additional.da || 0) + (bill.additional.permit || 0);
  const parkingOther = (bill.additional.parking || 0) + (bill.additional.other || 0);
  const lessAdvDisc = (bill.advance || 0) + (bill.discount || 0);

  const termsLines = (settings.rates.terms || '')
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .map((line) => `<div class="term-line">${esc(line)}</div>`)
    .join('');

  const hrsPerDay =
    bill.totalHours && bill.days
      ? fmtNum(Math.round((bill.totalHours / bill.days) * 100) / 100)
      : fmtNum(bill.totalHours);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4; margin: 7mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Times New Roman', Georgia, serif;
      color: #000000;
      font-size: 11px;
      background: #ffffff;
    }
    .outer-box {
      border: 1.5px solid #000000;
      width: 100%;
    }
    .header-area {
      padding: 8px 10px 4px 10px;
      position: relative;
    }
    .header-top {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .logo-wrap {
      width: 72px;
      height: 54px;
      margin-right: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .logo-wrap img {
      max-width: 72px;
      max-height: 54px;
      object-fit: contain;
    }
    .logo-fallback {
      background: linear-gradient(135deg, #4a0e4e 0%, #8e1b6e 100%);
      color: #ffd700;
      font-family: Arial, sans-serif;
      font-weight: 900;
      font-size: 12px;
      padding: 6px 8px;
      border-radius: 6px;
      text-align: center;
      line-height: 1.1;
    }
    .brand-title {
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 24px;
      font-weight: 900;
      color: #b91c1c;
      letter-spacing: 0.4px;
      text-shadow: 0.5px 0.5px 0px #7f1d1d;
      text-align: center;
    }
    .address-block {
      text-align: center;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 12px;
      font-weight: 700;
      color: #000000;
      line-height: 1.35;
      margin-top: 2px;
    }
    .contact-strip {
      display: flex;
      justify-content: space-between;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      padding: 4px 6px 3px 6px;
      text-decoration: underline;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    td, th {
      border: 1px solid #000000;
      padding: 3.2px 6px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10.5px;
      color: #000000;
      vertical-align: middle;
      word-wrap: break-word;
    }
    .b { font-weight: 700; }
    .c { text-align: center; }
    .r { text-align: right; }
    .sec-bar {
      background-color: #d9e1f2;
      font-weight: 700;
      font-size: 10.5px;
      padding: 3px 6px;
      border-top: 1px solid #000000;
      border-bottom: 1px solid #000000;
      font-family: Arial, Helvetica, sans-serif;
    }
    .words-cell {
      padding: 5px 6px;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      vertical-align: top;
      line-height: 1.35;
    }
    .terms-footer {
      border-top: 1px solid #000000;
      padding: 6px 8px 8px 8px;
      font-family: Arial, Helvetica, sans-serif;
    }
    .terms-title {
      font-weight: 700;
      font-size: 10.5px;
      text-decoration: underline;
      margin-bottom: 4px;
    }
    .terms-body-wrap {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .terms-list {
      width: 66%;
      font-size: 9.2px;
      font-weight: 600;
      line-height: 1.48;
    }
    .sig-area {
      width: 32%;
      text-align: center;
      padding-top: 12px;
    }
    .sig-firm-top {
      font-family: Georgia, serif;
      font-size: 12.5px;
      font-weight: 800;
      color: #1e293b;
      margin-bottom: 2px;
    }
    .sig-img {
      max-height: 44px;
      max-width: 130px;
      object-fit: contain;
      display: block;
      margin: 0 auto;
    }
    .sig-proprietor {
      font-size: 11px;
      font-weight: 800;
      text-align: right;
      padding-right: 12px;
      margin-top: 2px;
    }
    .sig-firm-bottom {
      font-family: Georgia, serif;
      font-size: 11.5px;
      font-weight: 800;
      color: #b91c1c;
      margin-top: 8px;
    }
  </style>
</head>
<body>
  <div class="outer-box">
    <div class="header-area">
      <div class="header-top">
        <div class="logo-wrap">
          ${
            settings.logo
              ? `<img src="${settings.logo}" />`
              : `<div class="logo-fallback">Shivneri<br/><span style="font-size:8px;color:#fff;">Travels</span></div>`
          }
        </div>
        <div class="brand-title">${esc(c.name)}</div>
      </div>
      <div class="address-block">
        Address : ${esc(c.address)}<br/>
        Mobile. No. : ${esc(c.mobile1)} , ${esc(c.mobile2)}
      </div>
      <div class="contact-strip">
        <span>E-mail : ${esc(c.email)}</span>
        <span>Web site: ${esc(c.website)}</span>
      </div>
    </div>

    <table>
      <colgroup>
        <col style="width: 17%;" />
        <col style="width: 41%;" />
        <col style="width: 18%;" />
        <col style="width: 24%;" />
      </colgroup>
      <tr>
        <td class="b">Bill. No. :</td>
        <td class="b">${esc(bill.billNumber)}</td>
        <td class="b">Date :</td>
        <td class="b">${fmtDateDots(bill.billDate)}</td>
      </tr>
      <tr>
        <td class="b">Name of party :</td>
        <td class="b">${esc(bill.partyName)}</td>
        <td class="b">Vehicle Type :</td>
        <td class="b">${esc(bill.vehicleType)}</td>
      </tr>
      <tr>
        <td class="b">Address :</td>
        <td class="b">${esc(bill.partyAddress)}</td>
        <td class="b">Vehicle No:</td>
        <td class="b">${esc(bill.vehicleNumber)}</td>
      </tr>
      <tr>
        <td class="b">GST No :</td>
        <td class="b">${esc(bill.gstNumber)}</td>
        <td class="b"></td>
        <td class="b"></td>
      </tr>
      <tr>
        <td class="b">Used by :</td>
        <td class="b">${esc(bill.usedBy)}</td>
        <td class="b">Driver Name :</td>
        <td class="b">${esc(bill.driverName)}</td>
      </tr>
      <tr>
        <td class="b">Journy From :</td>
        <td class="b">${esc(bill.journeyFrom)}${bill.journeyTo ? ` to ${esc(bill.journeyTo)}` : ''}</td>
        <td class="b">Journy Period :</td>
        <td class="b">${esc(bill.journeyPeriod || fmtDateDots(bill.startDate))}</td>
      </tr>
    </table>

    <div class="sec-bar">USAGE</div>
    <table>
      <colgroup>
        <col style="width: 14%;" />
        <col style="width: 18%;" />
        <col style="width: 18%;" />
        <col style="width: 16%;" />
        <col style="width: 14%;" />
        <col style="width: 20%;" />
      </colgroup>
      <tr>
        <td class="b">Closing :</td>
        <td class="b r">${bill.closeKms ? `${bill.closeKms} Kms.` : 'Kms.'}</td>
        <td class="b c">Hrs/Day</td>
        <td class="b c">${fmtTime12(bill.closeTime)}</td>
        <td class="b">Date:</td>
        <td class="b">${bill.closeDate ? fmtDateDots(bill.closeDate) : ''}</td>
      </tr>
      <tr>
        <td class="b">Starting :</td>
        <td class="b r">${bill.startKms ? `${bill.startKms} Kms.` : 'Kms.'}</td>
        <td class="b c">Hrs/Day</td>
        <td class="b c">${fmtTime12(bill.startTime)}</td>
        <td class="b">Date:</td>
        <td class="b">${bill.startDate ? fmtDateDots(bill.startDate) : ''}</td>
      </tr>
      <tr>
        <td class="b">Total &nbsp;&nbsp;&nbsp; :</td>
        <td class="b r">${bill.totalKms ? `${bill.totalKms} Kms.` : 'Kms.'}</td>
        <td class="b c">Hrs/Day</td>
        <td class="b c">${esc(hrsPerDay)}</td>
        <td class="b">Days :</td>
        <td class="b">${bill.days ? esc(bill.days) : ''}</td>
      </tr>
    </table>

    <div class="sec-bar">1) LOCAL PACKAGE/PUNE/MUMBAI AIR DROP &amp;PICK UP</div>
    <table>
      <colgroup>
        <col style="width: 38%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
        <col style="width: 14%;" />
        <col style="width: 12%;" />
      </colgroup>
      <tr>
        <td class="b">Min. Charges for 8 Hrs &amp; 80 Kms.</td>
        <td class="b c"></td>
        <td class="b c">Rs.</td>
        <td class="b c">${esc(localMin)}</td>
        <td class="b"></td>
        <td class="b r">${esc(localMinAmt)}</td>
      </tr>
      <tr>
        <td class="b">Extra Hours. (Waiting)</td>
        <td class="b c">${esc(localExHrs)}</td>
        <td class="b c">Hrs @ Rs</td>
        <td class="b c">${esc(localExHrRate)}</td>
        <td class="b">Per Hour</td>
        <td class="b r">${esc(localExHrAmt)}</td>
      </tr>
      <tr>
        <td class="b">Extra Kms.</td>
        <td class="b c">${esc(localExKms)}</td>
        <td class="b c">Kms @ Rs</td>
        <td class="b c">${esc(localExKmRate)}</td>
        <td class="b">Per km.</td>
        <td class="b r">${esc(localExKmAmt)}</td>
      </tr>
    </table>

    <div class="sec-bar">2) OUTSTATION PACKAGE/ONE DAY 300KM PACKAGE:</div>
    <table>
      <colgroup>
        <col style="width: 38%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
        <col style="width: 14%;" />
        <col style="width: 12%;" />
      </colgroup>
      <tr>
        <td class="b">Minimum average running</td>
        <td class="b c">${esc(outMinKms)}</td>
        <td class="b c">Kms. X</td>
        <td class="b c">${outRate ? `RS. ${outRate}` : 'RS.'}</td>
        <td class="b">No. of days. ${esc(outDays)}</td>
        <td class="b r">${esc(outBaseAmt)}</td>
      </tr>
      <tr>
        <td class="b">Total Running</td>
        <td class="b c">${esc(outTotalKms)}</td>
        <td class="b c">Kms Rs.</td>
        <td class="b c">${outExRate ? `RS. ${outExRate}` : 'RS.'}</td>
        <td class="b"></td>
        <td class="b r">${esc(outExAmt)}</td>
      </tr>
    </table>

    <div class="sec-bar">3) MUMBAI DROP &amp; PICK UP PACKAGE :</div>
    <table>
      <colgroup>
        <col style="width: 38%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
        <col style="width: 14%;" />
        <col style="width: 12%;" />
      </colgroup>
      <tr>
        <td class="b">Lump sum fix amount up to</td>
        <td class="b c"></td>
        <td class="b c">Kms Rs.</td>
        <td class="b c">${esc(mumLump)}</td>
        <td class="b"></td>
        <td class="b r">${esc(mumLump)}</td>
      </tr>
      <tr>
        <td class="b">Extra Kms.</td>
        <td class="b c">${esc(mumExKms)}</td>
        <td class="b c">Kms. '@ Rs.</td>
        <td class="b c">${esc(mumExRate)}</td>
        <td class="b">Per Km.</td>
        <td class="b r">${esc(mumExAmt)}</td>
      </tr>
      <tr>
        <td class="b">Driver Allownce.</td>
        <td class="b c">${esc(mumDays)}</td>
        <td class="b c">Days '@ Rs</td>
        <td class="b c">${esc(mumAllowRate)}</td>
        <td class="b">Per Day</td>
        <td class="b r">${esc(mumAllowAmt)}</td>
      </tr>
      <tr>
        <td class="b">Late Night Charges</td>
        <td class="b c">${esc(mumNights)}</td>
        <td class="b c">Night'@Rs.</td>
        <td class="b c">${esc(mumNightRate)}</td>
        <td class="b">Per Night</td>
        <td class="b r">${esc(mumNightAmt)}</td>
      </tr>
    </table>

    <table>
      <colgroup>
        <col style="width: 24%;" />
        <col style="width: 24%;" />
        <col style="width: 28%;" />
        <col style="width: 12%;" />
        <col style="width: 12%;" />
      </colgroup>
      <tr>
        <td colspan="3" class="words-cell">
          RUPEES IN WORDS &nbsp;&nbsp; - &nbsp;&nbsp;&nbsp;&nbsp; ${esc(amountInWords(bill.netAmount))}
        </td>
        <td class="b">Total<br/>Amount</td>
        <td class="b r">${fmtNumZero(bill.packageTotal)}</td>
      </tr>
      <tr>
        <td colspan="2" class="b c">SUBJECT TO PUNE JURISDICTION.</td>
        <td colspan="2" class="b">Toll taxes, DA, permit charges</td>
        <td class="b r">${fmtNumZero(tollDaPermit)}</td>
      </tr>
      <tr>
        <td class="b">GSTN : ${esc(c.gstin)}</td>
        <td class="b">Pan No. : ${esc(c.pan)}</td>
        <td colspan="2" class="b">Parking charges</td>
        <td class="b r">${parkingOther ? fmtNumZero(parkingOther) : ''}</td>
      </tr>
      <tr>
        <td colspan="2" class="b">SAC NO. : ${esc(c.sac)}</td>
        <td colspan="2" class="b">Total</td>
        <td class="b r">${fmtNumZero(bill.subtotal)}</td>
      </tr>
      <tr>
        <td colspan="2" rowspan="4" style="border-bottom:none;"></td>
        <td colspan="2" class="b">CGST ${bill.gstEnabled ? `${bill.cgstPercent}%` : '0%'}</td>
        <td class="b r">${fmtNumZero(bill.cgst)}</td>
      </tr>
      <tr>
        <td colspan="2" class="b">SGST ${bill.gstEnabled ? `${bill.sgstPercent}%` : '0%'}</td>
        <td class="b r">${fmtNumZero(bill.sgst)}</td>
      </tr>
      <tr>
        <td colspan="2" class="b">(-) Less Advance / Discount</td>
        <td class="b r">${fmtNumZero(lessAdvDisc)}</td>
      </tr>
      <tr>
        <td colspan="2" class="b">Net Balance Amount</td>
        <td class="b r">${fmtNumZero(bill.netAmount)}</td>
      </tr>
    </table>

    <div class="terms-footer">
      <div class="terms-title">TERMS AND CONDITIONS:-</div>
      <div class="terms-body-wrap">
        <div class="terms-list">
          ${termsLines}
        </div>
        <div class="sig-area">
          <div class="sig-firm-top">Shivneri Tours &amp; Travels</div>
          ${settings.signature ? `<img class="sig-img" src="${settings.signature}" />` : '<div style="height:36px;"></div>'}
          <div class="sig-proprietor">Proprietor</div>
          <div class="sig-firm-bottom">SHIVNERI TOURS AND TRAVELS</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function generateBillPdfUri(bill: Bill, settings: Settings): Promise<string> {
  const html = buildBillHtml(bill, settings);
  const result = await Print.printToFileAsync({
    html,
    width: 595,
    height: 842,
    base64: true,
  });

  const safeName = `${bill.billNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;

  if (baseDir && result.base64) {
    const dest = `${baseDir}${safeName}`;
    await FileSystem.writeAsStringAsync(dest, result.base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return dest;
  }

  return result.uri;
}

export async function printBillPdf(bill: Bill, settings: Settings): Promise<void> {
  try {
    const html = buildBillHtml(bill, settings);
    await Print.printAsync({ html });
  } catch (e) {
    Alert.alert('Print Error', e instanceof Error ? e.message : 'Unable to open print dialog.');
  }
}

export async function shareBillPdf(bill: Bill, settings: Settings, dialogTitle?: string): Promise<void> {
  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert('Sharing Unavailable', 'File sharing is not supported on this device.');
      return;
    }
    const pdfUri = await generateBillPdfUri(bill, settings);
    await Sharing.shareAsync(pdfUri, {
      mimeType: 'application/pdf',
      dialogTitle: dialogTitle || `Share Bill ${bill.billNumber}`,
      UTI: 'com.adobe.pdf',
    });
  } catch (e) {
    Alert.alert('Share Error', e instanceof Error ? e.message : 'Could not generate or share PDF.');
  }
}
