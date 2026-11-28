import blueprint from '../../firebase-blueprint.json';
import {
  AccountEntity,
  AccountType,
  CategoryEntity,
  LoanDirection,
  LoanEntity,
  LoanPaymentEntity,
  ThemeMode,
  TransactionEntity,
  TransactionType,
  UserSettingsEntity,
} from '../types/saldo';

const accProps = blueprint.entities.Account.properties;
const catProps = blueprint.entities.Category.properties;
const txProps = blueprint.entities.Transaction.properties;
const loanProps = blueprint.entities.Loan.properties;
const payProps = blueprint.entities.LoanPayment.properties;
const settingsProps = blueprint.entities.UserSettings.properties;

export const BLUEPRINT_LIMITS = {
  idPattern: new RegExp(accProps.id.pattern),
  idMaxLength: accProps.id.maxLength,
  accountNameMax: accProps.name.maxLength,
  categoryNameMax: catProps.name.maxLength,
  iconKeyMax: accProps.iconKey.maxLength,
  txTitleMax: txProps.title.maxLength,
  notesMax: txProps.notes.maxLength,
  personNameMax: loanProps.personName.maxLength,
  paymentNoteMax: payProps.note.maxLength,
  currencySymbolMax: settingsProps.currencySymbol.maxLength,
  pcWebAppUrlMax: settingsProps.pcWebAppUrl.maxLength,
} as const;

export function makeSafeDocId(prefix: string): string {
  const rawRandom =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12)
      : Math.random().toString(36).replace(/[^a-zA-Z0-9]/g, '').slice(0, 10);
  return sanitizeDocId(`${prefix}_${rawRandom}`, prefix);
}

export function sanitizeDocId(rawId: string, fallbackPrefix: string): string {
  const cleaned = rawId
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, BLUEPRINT_LIMITS.idMaxLength);
  if (cleaned.length > 0 && BLUEPRINT_LIMITS.idPattern.test(cleaned)) {
    return cleaned;
  }
  return makeSafeDocId(fallbackPrefix);
}

export function sanitizeOptionalDocId(rawId: string | null | undefined): string | null {
  if (!rawId || !rawId.trim()) return null;
  const cleaned = rawId
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, BLUEPRINT_LIMITS.idMaxLength);
  return cleaned.length > 0 && BLUEPRINT_LIMITS.idPattern.test(cleaned) ? cleaned : null;
}

function finiteNumber(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

function clampString(value: string, maxLen: number, fallback: string): string {
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeAccountForBlueprint(
  input: Omit<AccountEntity, 'userId'> & { userId?: string },
  userId: string,
): AccountEntity {
  const validType = Object.values(AccountType).includes(input.accountType)
    ? input.accountType
    : AccountType.CASH;
  return {
    id: sanitizeDocId(input.id, 'acc'),
    userId,
    name: clampString(input.name, BLUEPRINT_LIMITS.accountNameMax, 'Cuenta'),
    accountType: validType,
    initialBalance: finiteNumber(input.initialBalance, 0),
    colorHex: finiteNumber(input.colorHex, 0xff059669),
    iconKey: clampString(input.iconKey, BLUEPRINT_LIMITS.iconKeyMax, 'wallet'),
    defaultAccount: Boolean(input.defaultAccount),
  };
}

export function sanitizeCategoryForBlueprint(
  input: Omit<CategoryEntity, 'userId'> & { userId?: string },
  userId: string,
): CategoryEntity {
  const validType =
    input.type === TransactionType.INCOME ? TransactionType.INCOME : TransactionType.EXPENSE;
  return {
    id: sanitizeDocId(input.id, 'cat'),
    userId,
    name: clampString(input.name, BLUEPRINT_LIMITS.categoryNameMax, 'Categoría'),
    colorHex: finiteNumber(input.colorHex, 0xff059669),
    iconKey: clampString(input.iconKey, BLUEPRINT_LIMITS.iconKeyMax, 'category'),
    type: validType,
    monthlyBudget:
      validType === TransactionType.EXPENSE
        ? Math.max(0, finiteNumber(input.monthlyBudget, 0))
        : 0,
    defaultCategory: Boolean(input.defaultCategory),
  };
}

export function sanitizeTransactionForBlueprint(
  input: Omit<TransactionEntity, 'userId'> & { userId?: string },
  userId: string,
): TransactionEntity {
  const validType = Object.values(TransactionType).includes(input.type)
    ? input.type
    : TransactionType.EXPENSE;
  return {
    id: sanitizeDocId(input.id, 'tx'),
    userId,
    title: clampString(input.title, BLUEPRINT_LIMITS.txTitleMax, 'Movimiento'),
    amount: Math.max(0.01, finiteNumber(input.amount, 0.01)),
    type: validType,
    categoryId:
      validType === TransactionType.TRANSFER
        ? null
        : sanitizeOptionalDocId(input.categoryId),
    accountId: sanitizeDocId(input.accountId, 'acc'),
    destinationAccountId:
      validType === TransactionType.TRANSFER
        ? sanitizeOptionalDocId(input.destinationAccountId)
        : null,
    timestamp: Math.max(0, finiteNumber(input.timestamp, Date.now())),
    notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMax),
  };
}

export function sanitizeLoanForBlueprint(
  input: Omit<LoanEntity, 'userId'> & { userId?: string },
  userId: string,
): LoanEntity {
  const direction =
    input.direction === LoanDirection.RECEIVED
      ? LoanDirection.RECEIVED
      : LoanDirection.GRANTED;
  const principalAmount = Math.max(0.01, finiteNumber(input.principalAmount, 0.01));
  const paidAmount = Math.min(
    principalAmount,
    Math.max(0, finiteNumber(input.paidAmount, 0)),
  );
  return {
    id: sanitizeDocId(input.id, 'loan'),
    userId,
    personName: clampString(input.personName, BLUEPRINT_LIMITS.personNameMax, 'Persona'),
    direction,
    principalAmount,
    paidAmount,
    loanDate: Math.max(0, finiteNumber(input.loanDate, Date.now())),
    dueDate:
      input.dueDate != null && Number.isFinite(input.dueDate)
        ? Math.max(0, input.dueDate)
        : null,
    notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMax),
    settled: Boolean(input.settled),
    accountId: sanitizeOptionalDocId(input.accountId),
    incomeCategoryId: sanitizeOptionalDocId(input.incomeCategoryId),
    expenseCategoryId: sanitizeOptionalDocId(input.expenseCategoryId),
    transactionId: sanitizeOptionalDocId(input.transactionId),
  };
}

export function sanitizeLoanPaymentForBlueprint(
  input: Omit<LoanPaymentEntity, 'userId'> & { userId?: string },
  userId: string,
): LoanPaymentEntity {
  return {
    id: sanitizeDocId(input.id, 'pay'),
    userId,
    loanId: sanitizeDocId(input.loanId, 'loan'),
    amount: Math.max(0.01, finiteNumber(input.amount, 0.01)),
    timestamp: Math.max(0, finiteNumber(input.timestamp, Date.now())),
    note: input.note.trim().slice(0, BLUEPRINT_LIMITS.paymentNoteMax),
    accountId: sanitizeOptionalDocId(input.accountId),
    categoryId: sanitizeOptionalDocId(input.categoryId),
    transactionId: sanitizeOptionalDocId(input.transactionId),
  };
}

export function sanitizeSettingsForBlueprint(
  input: Omit<UserSettingsEntity, 'userId'> & { userId?: string },
  userId: string,
): UserSettingsEntity {
  const validTheme = Object.values(ThemeMode).includes(input.themeMode)
    ? input.themeMode
    : ThemeMode.SYSTEM;
  return {
    id: sanitizeDocId(input.id || 'preferences', 'preferences'),
    userId,
    currencySymbol: clampString(
      input.currencySymbol,
      BLUEPRINT_LIMITS.currencySymbolMax,
      '$',
    ),
    themeMode: validTheme,
    pcWebAppUrl: input.pcWebAppUrl.trim().slice(0, BLUEPRINT_LIMITS.pcWebAppUrlMax),
  };
}
