import type { AdminDbColumnDescriptor } from './types';

/** Isi formulir. `null` berarti NULL; angka, tanggal, dan daftar tetap teks sampai ditinjau. */
export type Draft = string | boolean | null;

type Column = Pick<
  AdminDbColumnDescriptor,
  'name' | 'label' | 'type' | 'nullable' | 'maxLength' | 'min' | 'max' | 'httpsOnly'
>;

type Parsed = { ok: true; value: unknown } | { ok: false; message: string };

const WIB_OFFSET_MS = 7 * 3_600_000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIST_MAX_ITEMS = 100;
const LIST_MAX_LENGTH = 300;

const wibFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  dateStyle: 'medium',
  timeStyle: 'medium',
});

/** Waktu untuk `<input type="datetime-local">`, selalu dalam WIB. */
export function toWibInput(moment: string | number | Date): string {
  return new Date(new Date(moment).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 19);
}

export function fromWibInput(local: string): string | null {
  const ms = Date.parse(`${local}+07:00`);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

export function formatWib(moment: string | number | Date): string {
  return `${wibFormat.format(new Date(moment))} WIB`;
}

export function toDraft(col: Column, value: unknown): Draft {
  if (value === null || value === undefined) return null;
  if (col.type === 'boolean') return Boolean(value);
  if (col.type === 'timestamptz') return toWibInput(String(value));
  if (col.type === 'text_list') return JSON.stringify(value, null, 2);
  return String(value);
}

export function parseDraft(col: Column, draft: Draft): Parsed {
  const text = typeof draft === 'string' ? draft.trim() : draft;
  // Server menyimpan teks kosong sebagai NULL, jadi pratinjaunya harus sama.
  if (text === null || text === '') {
    return col.nullable
      ? { ok: true, value: null }
      : { ok: false, message: `${col.label} wajib diisi.` };
  }
  if (typeof text === 'boolean') return { ok: true, value: text };

  switch (col.type) {
    case 'integer':
    case 'number': {
      // "39.000" tidak boleh diam-diam menjadi 39.
      if (col.type === 'integer' && !/^-?\d+$/.test(text)) {
        return { ok: false, message: 'Isi dengan bilangan bulat tanpa titik atau koma.' };
      }
      const value = Number(text.replace(',', '.'));
      if (!Number.isFinite(value)) return { ok: false, message: 'Isi dengan angka.' };
      if (col.min !== null && value < col.min) return { ok: false, message: `Paling kecil ${col.min}.` };
      if (col.max !== null && value > col.max) return { ok: false, message: `Paling besar ${col.max}.` };
      return { ok: true, value };
    }
    case 'timestamptz': {
      const value = fromWibInput(text);
      return value ? { ok: true, value } : { ok: false, message: 'Tanggal atau jam tidak valid.' };
    }
    case 'uuid':
      return UUID_REGEX.test(text)
        ? { ok: true, value: text.toLowerCase() }
        : { ok: false, message: 'Isi dengan UUID yang lengkap.' };
    case 'text_list':
      return parseTextList(text);
    case 'text':
      if (col.maxLength !== null && text.length > col.maxLength) {
        return { ok: false, message: `Paling panjang ${col.maxLength} karakter, sekarang ${text.length}.` };
      }
      if (col.httpsOnly && !text.startsWith('https://')) {
        return { ok: false, message: 'Alamat harus diawali https://.' };
      }
      return { ok: true, value: text };
    default:
      return { ok: true, value: text };
  }
}

function parseTextList(text: string): Parsed {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { ok: false, message: `JSON belum benar: ${(error as Error).message}` };
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    return { ok: false, message: 'Isinya harus daftar teks, misalnya ["Pos 1", "Pos 2"].' };
  }
  const items = value.map((item: string) => item.trim());
  if (items.length > LIST_MAX_ITEMS) {
    return { ok: false, message: `Paling banyak ${LIST_MAX_ITEMS} butir.` };
  }
  if (items.some((item) => !item || item.length > LIST_MAX_LENGTH)) {
    return { ok: false, message: `Setiap butir harus berisi 1 sampai ${LIST_MAX_LENGTH} karakter.` };
  }
  return { ok: true, value: items };
}

export function sameValue(col: Column, a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a ?? null) === (b ?? null);
  }
  if (col.type === 'timestamptz') return Date.parse(String(a)) === Date.parse(String(b));
  // Kolom numeric datang sebagai teks dari PostgreSQL.
  if (col.type === 'integer' || col.type === 'number') return Number(a) === Number(b);
  if (col.type === 'text_list') return JSON.stringify(a) === JSON.stringify(b);
  return a === b;
}

export function displayValue(col: Column, value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (value === '') return '(teks kosong)';
  if (col.type === 'boolean') return value ? 'Ya' : 'Tidak';
  if (col.type === 'timestamptz') return formatWib(String(value));
  if (col.type === 'text_list') return JSON.stringify(value, null, 2);
  return String(value);
}
