import * as SQLite from 'expo-sqlite';
import type { Bill, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('shivneri_billing.db');
    await initDb(dbInstance);
  }
  return dbInstance;
}

async function initDb(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY NOT NULL,
      bill_number TEXT UNIQUE NOT NULL,
      bill_date TEXT NOT NULL,
      party_name TEXT,
      vehicle_number TEXT,
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      total_amount REAL NOT NULL DEFAULT 0,
      amount_received REAL NOT NULL DEFAULT 0,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS bills_bill_date_idx ON bills (bill_date);
    CREATE INDEX IF NOT EXISTS bills_party_name_idx ON bills (party_name);

    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL,
      bill_seq INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );
  `);

  const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM app_settings WHERE id = 1');
  if (!row) {
    await db.runAsync(
      'INSERT INTO app_settings (id, data, bill_seq, updated_at) VALUES (1, ?, 1, ?)',
      JSON.stringify(DEFAULT_SETTINGS),
      new Date().toISOString()
    );
  }
}

export async function loadSettings(): Promise<Settings> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM app_settings WHERE id = 1');
  if (!row) return { ...DEFAULT_SETTINGS };
  try {
    const stored = JSON.parse(row.data) as Partial<Settings>;
    return {
      company: { ...DEFAULT_SETTINGS.company, ...stored.company },
      rates: { ...DEFAULT_SETTINGS.rates, ...stored.rates },
      logo: stored.logo ?? null,
      signature: stored.signature ?? null,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: Settings, nextBillSeq?: number): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  if (nextBillSeq !== undefined) {
    await db.runAsync(
      'UPDATE app_settings SET data = ?, bill_seq = ?, updated_at = ? WHERE id = 1',
      JSON.stringify(settings),
      nextBillSeq,
      now
    );
  } else {
    await db.runAsync(
      'UPDATE app_settings SET data = ?, updated_at = ? WHERE id = 1',
      JSON.stringify(settings),
      now
    );
  }
}

export async function loadBillSeq(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ bill_seq: number }>('SELECT bill_seq FROM app_settings WHERE id = 1');
  return row?.bill_seq ?? 1;
}

export async function saveBillSeq(seq: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE app_settings SET bill_seq = ?, updated_at = ? WHERE id = 1', seq, new Date().toISOString());
}

export async function loadBills(): Promise<Bill[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; data: string; created_at: string }>(
    'SELECT id, data, created_at FROM bills ORDER BY created_at DESC'
  );
  return rows.map((r) => {
    const parsed = JSON.parse(r.data) as Bill;
    return {
      ...parsed,
      id: r.id,
      createdAt: r.created_at,
    };
  });
}

function getStatus(bill: Bill): string {
  if (bill.netAmount <= 0 || bill.payment.received >= bill.netAmount - 0.009) return 'Paid';
  return bill.payment.received > 0 ? 'Partially Paid' : 'Pending';
}

export async function insertBill(bill: Bill): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO bills (
      id, bill_number, bill_date, party_name, vehicle_number,
      payment_status, total_amount, amount_received, data, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    bill.id,
    bill.billNumber,
    bill.billDate,
    bill.partyName || null,
    bill.vehicleNumber || null,
    getStatus(bill),
    bill.netAmount,
    bill.payment.received,
    JSON.stringify(bill),
    bill.createdAt,
    bill.updatedAt
  );
}

export async function updateBill(bill: Bill): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE bills SET
      bill_number = ?,
      bill_date = ?,
      party_name = ?,
      vehicle_number = ?,
      payment_status = ?,
      total_amount = ?,
      amount_received = ?,
      data = ?,
      updated_at = ?
    WHERE id = ?`,
    bill.billNumber,
    bill.billDate,
    bill.partyName || null,
    bill.vehicleNumber || null,
    getStatus(bill),
    bill.netAmount,
    bill.payment.received,
    JSON.stringify(bill),
    bill.updatedAt,
    bill.id
  );
}

export async function deleteBill(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM bills WHERE id = ?', id);
}

export async function restoreFullBackup(payload: { settings?: Settings; bills?: Bill[] }): Promise<number> {
  const db = await getDb();
  if (payload.settings) {
    await saveSettings(payload.settings);
  }
  let importedCount = 0;
  if (Array.isArray(payload.bills)) {
    let maxSeq = await loadBillSeq();
    for (const b of payload.bills) {
      await db.runAsync(
        `INSERT OR REPLACE INTO bills (
          id, bill_number, bill_date, party_name, vehicle_number,
          payment_status, total_amount, amount_received, data, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        b.id,
        b.billNumber,
        b.billDate,
        b.partyName || null,
        b.vehicleNumber || null,
        getStatus(b),
        b.netAmount,
        b.payment.received,
        JSON.stringify(b),
        b.createdAt || new Date().toISOString(),
        b.updatedAt || new Date().toISOString()
      );
      const seqNum = parseInt(b.billNumber.split('-').pop() || '0', 10);
      if (!isNaN(seqNum) && seqNum >= maxSeq) {
        maxSeq = seqNum + 1;
      }
      importedCount++;
    }
    await saveBillSeq(maxSeq);
  }
  return importedCount;
}

export function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
