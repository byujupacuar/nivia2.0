export enum TransactionType {
  EXPENSE = 'EXPENSE',
  INCOME = 'INCOME',
  TRANSFER = 'TRANSFER',
}

export enum LoanDirection {
  GRANTED = 'GRANTED',
  RECEIVED = 'RECEIVED',
}

export enum AccountType {
  CASH = 'CASH',
  BANK = 'BANK',
  CARD = 'CARD',
  SAVINGS = 'SAVINGS',
  OTHER = 'OTHER',
}

export const AccountTypeMeta: Record<AccountType, { label: string; defaultIconKey: string }> = {
  [AccountType.CASH]: { label: 'Efectivo', defaultIconKey: 'wallet' },
  [AccountType.BANK]: { label: 'Banco', defaultIconKey: 'bank' },
  [AccountType.CARD]: { label: 'Tarjeta', defaultIconKey: 'card' },
  [AccountType.SAVINGS]: { label: 'Ahorros', defaultIconKey: 'savings' },
  [AccountType.OTHER]: { label: 'Otra', defaultIconKey: 'money' },
};

export enum ThemeMode {
  SYSTEM = 'SYSTEM',
  LIGHT = 'LIGHT',
  DARK = 'DARK',
}

export const ThemeModeLabels: Record<ThemeMode, string> = {
  [ThemeMode.SYSTEM]: 'Sistema',
  [ThemeMode.LIGHT]: 'Claro',
  [ThemeMode.DARK]: 'Oscuro',
};

export interface AccountEntity {
  id: string;
  userId: string;
  name: string;
  accountType: AccountType;
  initialBalance: number;
  colorHex: number; // ARGB 0xFF...
  iconKey: string;
  defaultAccount: boolean;
}

export interface CategoryEntity {
  id: string;
  userId: string;
  name: string;
  colorHex: number;
  iconKey: string;
  type: TransactionType.EXPENSE | TransactionType.INCOME;
  monthlyBudget: number;
  defaultCategory: boolean;
}

export interface TransactionEntity {
  id: string;
  userId: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string | null;
  accountId: string;
  destinationAccountId: string | null;
  timestamp: number;
  notes: string;
}

export interface LoanEntity {
  id: string;
  userId: string;
  personName: string;
  direction: LoanDirection;
  principalAmount: number;
  paidAmount: number;
  loanDate: number;
  dueDate: number | null;
  notes: string;
  settled: boolean;
  accountId: string | null;
  incomeCategoryId: string | null;
  expenseCategoryId: string | null;
  transactionId: string | null;
}

export interface LoanPaymentEntity {
  id: string;
  userId: string;
  loanId: string;
  amount: number;
  timestamp: number;
  note: string;
  accountId: string | null;
  categoryId: string | null;
  transactionId: string | null;
}

export interface UserSettingsEntity {
  id: string;
  userId: string;
  currencySymbol: string;
  themeMode: ThemeMode;
  pcWebAppUrl: string;
}

export interface AccountItemUi {
  account: AccountEntity;
  currentBalance: number;
  monthIncome: number;
  monthExpense: number;
}

export interface TransactionItemUi {
  transaction: TransactionEntity;
  category: CategoryEntity | null;
  account: AccountEntity | null;
  destinationAccount: AccountEntity | null;
}

export enum BudgetHealth {
  NO_LIMIT = 'NO_LIMIT',
  HEALTHY = 'HEALTHY',
  CAUTION = 'CAUTION',
  EXCEEDED = 'EXCEEDED',
}

export interface CategoryBudgetUi {
  category: CategoryEntity;
  spentAmount: number;
  remainingAmount: number;
  progressRatio: number;
  health: BudgetHealth;
}

export interface CategorySliceUi {
  category: CategoryEntity;
  amount: number;
  percentage: number;
}

export interface MonthlyBarPoint {
  year: number;
  month: number;
  incomeTotal: number;
  expenseTotal: number;
}

export interface LoanItemUi {
  loan: LoanEntity;
  remainingAmount: number;
  progressRatio: number;
  payments: LoanPaymentEntity[];
  accountName: string | null;
  incomeCategoryName: string | null;
  expenseCategoryName: string | null;
}

export enum LoanFilter {
  ALL = 'ALL',
  GRANTED = 'GRANTED',
  RECEIVED = 'RECEIVED',
  SETTLED = 'SETTLED',
}

export const LoanFilterLabels: Record<LoanFilter, string> = {
  [LoanFilter.ALL]: 'Todos',
  [LoanFilter.GRANTED]: 'Otorgados',
  [LoanFilter.RECEIVED]: 'Recibidos',
  [LoanFilter.SETTLED]: 'Saldados',
};

export enum TransactionFilter {
  ALL = 'ALL',
  EXPENSES = 'EXPENSES',
  INCOMES = 'INCOMES',
  TRANSFERS = 'TRANSFERS',
}

export const TransactionFilterLabels: Record<TransactionFilter, string> = {
  [TransactionFilter.ALL]: 'Todos',
  [TransactionFilter.EXPENSES]: 'Gastos',
  [TransactionFilter.INCOMES]: 'Ingresos',
  [TransactionFilter.TRANSFERS]: 'Transferencias',
};

export enum ReportPeriodPreset {
  MONTH = 'MONTH',
  LAST_7_DAYS = 'LAST_7_DAYS',
  LAST_30_DAYS = 'LAST_30_DAYS',
  THIS_YEAR = 'THIS_YEAR',
  CUSTOM = 'CUSTOM',
}

export const ReportPeriodPresetLabels: Record<ReportPeriodPreset, string> = {
  [ReportPeriodPreset.MONTH]: 'Por mes',
  [ReportPeriodPreset.LAST_7_DAYS]: '7 días',
  [ReportPeriodPreset.LAST_30_DAYS]: '30 días',
  [ReportPeriodPreset.THIS_YEAR]: 'Este año',
  [ReportPeriodPreset.CUSTOM]: 'Rango',
};

export interface ReminderSettingsUi {
  enabled: boolean;
  hour: number;
  minute: number;
  skipIfLoggedToday: boolean;
  lastLoggedTransactionAt: number;
}

export interface SaldoBackupPayload {
  schemaVersion: number;
  revision: number;
  exportedAt: number;
  updatedAt: number;
  lastModifiedBy: string;
  currencySymbol: string;
  themeMode: string;
  accounts: Array<{
    id: number;
    name: string;
    accountType: string;
    initialBalance: number;
    colorHex: number;
    iconKey: string;
    isDefault: boolean;
    createdAt: number;
  }>;
  categories: Array<{
    id: number;
    name: string;
    colorHex: number;
    iconKey: string;
    type: string;
    monthlyBudget: number;
    isDefault: boolean;
    createdAt: number;
  }>;
  transactions: Array<{
    id: number;
    title: string;
    amount: number;
    type: string;
    categoryId: number | null;
    accountId: number;
    destinationAccountId: number | null;
    timestamp: number;
    notes: string;
  }>;
  loans: Array<{
    id: number;
    personName: string;
    direction: string;
    principalAmount: number;
    paidAmount: number;
    createdAt: number;
    dueDate: number | null;
    notes: string;
    isSettled: boolean;
    accountId: number | null;
    incomeCategoryId: number | null;
    expenseCategoryId: number | null;
    transactionId: number | null;
  }>;
  loanPayments: Array<{
    id: number;
    loanId: number;
    amount: number;
    timestamp: number;
    note: string;
    accountId: number | null;
    categoryId: number | null;
    transactionId: number | null;
  }>;
}

export const CategoryColorSwatches: number[] = [
  0xff059669, // Emerald
  0xff0284c7, // Sky Blue
  0xffe11d48, // Rose
  0xffd97706, // Amber
  0xff7c3aed, // Violet
  0xff0d9488, // Teal
  0xffea580c, // Orange
  0xff2563eb, // Cobalt
  0xffdb2777, // Pink
  0xff65a30d, // Lime
  0xff4f46e5, // Indigo
  0xff475569, // Slate
];

export const DefaultSaldoSeeds = {
  defaultAccounts(userId = 'local_offline_user'): AccountEntity[] {
    return [
      {
        id: 'default_acc_cash',
        userId,
        name: 'Efectivo',
        accountType: AccountType.CASH,
        initialBalance: 0,
        colorHex: 0xff059669,
        iconKey: 'wallet',
        defaultAccount: true,
      },
      {
        id: 'default_acc_bank',
        userId,
        name: 'Banco principal',
        accountType: AccountType.BANK,
        initialBalance: 0,
        colorHex: 0xff0284c7,
        iconKey: 'bank',
        defaultAccount: true,
      },
      {
        id: 'default_acc_savings',
        userId,
        name: 'Ahorros',
        accountType: AccountType.SAVINGS,
        initialBalance: 0,
        colorHex: 0xff7c3aed,
        iconKey: 'savings',
        defaultAccount: false,
      },
    ];
  },

  defaultCategories(userId = 'local_offline_user'): CategoryEntity[] {
    return [
      {
        id: 'default_cat_food',
        userId,
        name: 'Alimentación',
        colorHex: 0xff059669,
        iconKey: 'restaurant',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_transport',
        userId,
        name: 'Transporte',
        colorHex: 0xff0284c7,
        iconKey: 'car',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_home',
        userId,
        name: 'Vivienda',
        colorHex: 0xff7c3aed,
        iconKey: 'home',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_utilities',
        userId,
        name: 'Servicios',
        colorHex: 0xffd97706,
        iconKey: 'bolt',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_health',
        userId,
        name: 'Salud',
        colorHex: 0xffe11d48,
        iconKey: 'medical',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_leisure',
        userId,
        name: 'Ocio',
        colorHex: 0xffea580c,
        iconKey: 'movie',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_shopping',
        userId,
        name: 'Compras',
        colorHex: 0xffdb2777,
        iconKey: 'shopping',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_loan_granted',
        userId,
        name: 'Préstamo otorgado',
        colorHex: 0xff7c3aed,
        iconKey: 'money',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: false,
      },
      {
        id: 'default_cat_loan_payment',
        userId,
        name: 'Pago de préstamos',
        colorHex: 0xff0284c7,
        iconKey: 'bank',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: false,
      },
      {
        id: 'default_cat_other_expense',
        userId,
        name: 'Otros gastos',
        colorHex: 0xff475569,
        iconKey: 'category',
        type: TransactionType.EXPENSE,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_salary',
        userId,
        name: 'Salario',
        colorHex: 0xff059669,
        iconKey: 'work',
        type: TransactionType.INCOME,
        monthlyBudget: 0,
        defaultCategory: true,
      },
      {
        id: 'default_cat_loan_received',
        userId,
        name: 'Préstamo recibido',
        colorHex: 0xff7c3aed,
        iconKey: 'money',
        type: TransactionType.INCOME,
        monthlyBudget: 0,
        defaultCategory: false,
      },
      {
        id: 'default_cat_other_income',
        userId,
        name: 'Otros ingresos',
        colorHex: 0xff0d9488,
        iconKey: 'money',
        type: TransactionType.INCOME,
        monthlyBudget: 0,
        defaultCategory: true,
      },
    ];
  },
};
