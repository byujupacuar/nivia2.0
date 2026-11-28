import { TransactionEntity, TransactionType } from '../types/saldo';

export interface MonthYear {
  year: number;
  month: number; // 1..12
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const SHORT_MONTH_NAMES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export const MonthYearUtils = {
  current(): MonthYear {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  },

  fromMillis(millis: number): MonthYear {
    const d = new Date(millis);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  },

  previous(my: MonthYear, steps = 1): MonthYear {
    const d = new Date(my.year, my.month - 1 - steps, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  },

  next(my: MonthYear): MonthYear {
    const d = new Date(my.year, my.month, 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  },

  startMillis(my: MonthYear): number {
    return new Date(my.year, my.month - 1, 1, 0, 0, 0, 0).getTime();
  },

  endMillis(my: MonthYear): number {
    return new Date(my.year, my.month, 1, 0, 0, 0, 0).getTime() - 1;
  },

  formattedTitle(my: MonthYear): string {
    const idx = Math.max(0, Math.min(11, my.month - 1));
    return `${MONTH_NAMES[idx]} ${my.year}`;
  },

  shortLabel(my: MonthYear): string {
    const idx = Math.max(0, Math.min(11, my.month - 1));
    return SHORT_MONTH_NAMES[idx];
  },
};

export interface CurrencyOption {
  symbol: string;
  name: string;
  code: string;
}

export const CurrencyCatalog = {
  options: [
    { symbol: 'Bs.', name: 'Bolivianos', code: 'BOB' },
    { symbol: '$', name: 'Dólares', code: 'USD' },
    { symbol: 'CLP$', name: 'Pesos chilenos', code: 'CLP' },
    { symbol: '€', name: 'Euros', code: 'EUR' },
    { symbol: 'S/', name: 'Soles', code: 'PEN' },
    { symbol: 'MX$', name: 'Pesos mexicanos', code: 'MXN' },
    { symbol: 'COL$', name: 'Pesos colombianos', code: 'COP' },
    { symbol: 'Q', name: 'Quetzales', code: 'GTQ' },
  ] as CurrencyOption[],

  labelFor(symbol: string): string {
    const match = this.options.find((o) => o.symbol === symbol);
    return match ? `${match.name} (${match.symbol})` : symbol;
  },
};

export const FormatUtils = {
  formatMoney(amount: number, currencySymbol: string, showSign = false): string {
    const absFormatted = Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const prefix =
      currencySymbol === 'Bs.' || currencySymbol === 'S/'
        ? `${currencySymbol} `
        : currencySymbol;
    if (amount < 0) return `-${prefix}${absFormatted}`;
    if (showSign && amount > 0) return `+${prefix}${absFormatted}`;
    return `${prefix}${absFormatted}`;
  },

  formatDate(millis: number): string {
    const d = new Date(millis);
    const day = String(d.getDate()).padStart(2, '0');
    const month = SHORT_MONTH_NAMES[d.getMonth()].toLowerCase();
    return `${day} ${month} ${d.getFullYear()}`;
  },

  formatShortDate(millis: number): string {
    const d = new Date(millis);
    const day = String(d.getDate()).padStart(2, '0');
    const month = SHORT_MONTH_NAMES[d.getMonth()].toLowerCase();
    return `${day} ${month}`;
  },

  formatDateTime(millis: number): string {
    const d = new Date(millis);
    const day = String(d.getDate()).padStart(2, '0');
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    const yr = d.getFullYear();
    const hr = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${mon}/${yr} ${hr}:${min}`;
  },

  formatIsoDate(millis: number): string {
    const d = new Date(millis);
    const yr = d.getFullYear();
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${yr}-${mon}-${day}`;
  },

  parseInputDateToLocalMillis(isoDate: string, fallbackMillis = Date.now()): number {
    const parts = isoDate.split('-').map((n) => Number(n));
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
      return fallbackMillis;
    }
    const prev = new Date(fallbackMillis);
    return new Date(
      parts[0],
      parts[1] - 1,
      parts[2],
      prev.getHours(),
      prev.getMinutes(),
      prev.getSeconds(),
      prev.getMilliseconds(),
    ).getTime();
  },
};

export const DateRangeUtils = {
  startOfDayMillis(millis: number): number {
    const d = new Date(millis);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
  },

  endOfDayMillis(millis: number): number {
    const d = new Date(millis);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
  },

  lastNDaysRange(days: number, referenceMillis = Date.now()): [number, number] {
    const safeDays = Math.max(1, days);
    const end = this.endOfDayMillis(referenceMillis);
    const ref = new Date(referenceMillis);
    ref.setDate(ref.getDate() - (safeDays - 1));
    const start = this.startOfDayMillis(ref.getTime());
    return [start, end];
  },

  thisYearRange(referenceMillis = Date.now()): [number, number] {
    const year = new Date(referenceMillis).getFullYear();
    const start = new Date(year, 0, 1, 0, 0, 0, 0).getTime();
    const end = new Date(year, 11, 31, 23, 59, 59, 999).getTime();
    return [start, end];
  },

  normalizeRange(firstMillis: number, secondMillis: number): [number, number] {
    const min = Math.min(firstMillis, secondMillis);
    const max = Math.max(firstMillis, secondMillis);
    return [this.startOfDayMillis(min), this.endOfDayMillis(max)];
  },

  formatRangeLabel(startMillis: number, endMillis: number): string {
    return `${FormatUtils.formatDate(startMillis)} – ${FormatUtils.formatDate(endMillis)}`;
  },
};

export const TransactionSearchMatcher = {
  normalize(text: string): string {
    if (!text) return '';
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  },

  matches(
    transaction: TransactionEntity,
    categoryName: string | null | undefined,
    sourceAccountName: string | null | undefined,
    destinationAccountName: string | null | undefined,
    query: string,
  ): boolean {
    const normalizedQuery = this.normalize(query.trim());
    if (!normalizedQuery) return true;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return true;

    const categoryLabel =
      transaction.type === TransactionType.TRANSFER
        ? 'Transferencia'
        : categoryName ?? '';

    const fields = [
      this.normalize(transaction.title),
      this.normalize(transaction.notes),
      this.normalize(categoryLabel),
      this.normalize(sourceAccountName ?? ''),
      this.normalize(destinationAccountName ?? ''),
    ];

    return tokens.every((token) => fields.some((field) => field.includes(token)));
  },
};

export function argbToCssHex(colorHex: number): string {
  const rgb = colorHex & 0xffffff;
  return `#${rgb.toString(16).padStart(6, '0')}`;
}

export function argbToRgba(colorHex: number, alpha: number): string {
  const r = (colorHex >> 16) & 0xff;
  const g = (colorHex >> 8) & 0xff;
  const b = colorHex & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
