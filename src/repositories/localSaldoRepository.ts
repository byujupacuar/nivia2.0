import {
  AccountEntity,
  AccountType,
  CategoryEntity,
  DefaultSaldoSeeds,
  LoanDirection,
  LoanEntity,
  LoanPaymentEntity,
  ReminderSettingsUi,
  SaldoBackupPayload,
  ThemeMode,
  TransactionEntity,
  TransactionType,
  UserSettingsEntity,
} from '../types/saldo';

export const LOCAL_USER_ID = 'local_offline_user';
const STORAGE_DATA_KEY = 'nivia_offline_local_v1';
const STORAGE_PREFS_KEY = 'nivia_user_prefs_v1';

export interface LocalStoreSnapshot {
  accounts: AccountEntity[];
  categories: CategoryEntity[];
  transactions: TransactionEntity[];
  loans: LoanEntity[];
  loanPayments: LoanPaymentEntity[];
  settings: UserSettingsEntity;
}

export interface LocalPreferences {
  themeMode: ThemeMode;
  currencySymbol: string;
  guestModeSkipped: boolean;
  pcWebAppUrl: string;
  reminder: ReminderSettingsUi;
  lastBackupRevision: number;
  lastBackupAt: number | null;
}

const DEFAULT_PREFERENCES: LocalPreferences = {
  themeMode: ThemeMode.SYSTEM,
  currencySymbol: '$',
  guestModeSkipped: false,
  pcWebAppUrl: '',
  reminder: {
    enabled: false,
    hour: 20,
    minute: 0,
    skipIfLoggedToday: true,
    lastLoggedTransactionAt: 0,
  },
  lastBackupRevision: 0,
  lastBackupAt: null,
};

function makeShortId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}`;
}

export function loadPreferences(): LocalPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<LocalPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      themeMode: Object.values(ThemeMode).includes(parsed.themeMode as ThemeMode)
        ? (parsed.themeMode as ThemeMode)
        : ThemeMode.SYSTEM,
      reminder: {
        ...DEFAULT_PREFERENCES.reminder,
        ...(parsed.reminder ?? {}),
      },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: LocalPreferences): void {
  try {
    localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function createInitialSnapshot(): LocalStoreSnapshot {
  return {
    accounts: DefaultSaldoSeeds.defaultAccounts(LOCAL_USER_ID),
    categories: DefaultSaldoSeeds.defaultCategories(LOCAL_USER_ID),
    transactions: [],
    loans: [],
    loanPayments: [],
    settings: {
      id: 'preferences',
      userId: LOCAL_USER_ID,
      currencySymbol: '$',
      themeMode: ThemeMode.SYSTEM,
      pcWebAppUrl: '',
    },
  };
}

export function loadStoreSnapshot(): LocalStoreSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_DATA_KEY);
    if (!raw) {
      const initial = createInitialSnapshot();
      saveStoreSnapshot(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStoreSnapshot>;
    const accounts =
      Array.isArray(parsed.accounts) && parsed.accounts.length > 0
        ? parsed.accounts
        : DefaultSaldoSeeds.defaultAccounts(LOCAL_USER_ID);
    const seededCats = DefaultSaldoSeeds.defaultCategories(LOCAL_USER_ID);
    let categories = Array.isArray(parsed.categories) ? parsed.categories : [];
    if (categories.length === 0) {
      categories = seededCats;
    } else {
      const loanSeedIds = new Set([
        'default_cat_loan_granted',
        'default_cat_loan_received',
        'default_cat_loan_payment',
      ]);
      const missing = seededCats.filter(
        (seed) =>
          loanSeedIds.has(seed.id) &&
          !categories.some(
            (c) =>
              c.type === seed.type &&
              c.name.toLowerCase() === seed.name.toLowerCase(),
          ),
      );
      if (missing.length > 0) {
        categories = [...categories, ...missing];
      }
    }

    return {
      accounts,
      categories,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      loans: Array.isArray(parsed.loans) ? parsed.loans : [],
      loanPayments: Array.isArray(parsed.loanPayments) ? parsed.loanPayments : [],
      settings: parsed.settings ?? {
        id: 'preferences',
        userId: LOCAL_USER_ID,
        currencySymbol: '$',
        themeMode: ThemeMode.SYSTEM,
        pcWebAppUrl: '',
      },
    };
  } catch {
    return createInitialSnapshot();
  }
}

export function saveStoreSnapshot(snap: LocalStoreSnapshot): void {
  try {
    localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const LocalRepositoryOps = {
  saveAccount(snap: LocalStoreSnapshot, input: Omit<AccountEntity, 'userId'>): LocalStoreSnapshot {
    const id = input.id.trim() || makeShortId('acc');
    const clean: AccountEntity = {
      ...input,
      id,
      userId: LOCAL_USER_ID,
      name: input.name.trim().slice(0, 100),
      iconKey: (input.iconKey || 'wallet').slice(0, 60),
    };
    const exists = snap.accounts.some((a) => a.id === id);
    const nextAccounts = exists
      ? snap.accounts.map((a) => (a.id === id ? clean : a))
      : [...snap.accounts, clean];
    return { ...snap, accounts: nextAccounts };
  },

  deleteAccountSafely(snap: LocalStoreSnapshot, account: AccountEntity): LocalStoreSnapshot {
    if (snap.accounts.length <= 1) {
      throw new Error('Debe existir al menos una cuenta activa.');
    }
    const fallback =
      snap.accounts.find((a) => a.id !== account.id && a.defaultAccount) ??
      snap.accounts.find((a) => a.id !== account.id)!;

    return {
      ...snap,
      accounts: snap.accounts.filter((a) => a.id !== account.id),
      transactions: snap.transactions.map((tx) => ({
        ...tx,
        accountId: tx.accountId === account.id ? fallback.id : tx.accountId,
        destinationAccountId:
          tx.destinationAccountId === account.id ? fallback.id : tx.destinationAccountId,
      })),
      loans: snap.loans.map((loan) => ({
        ...loan,
        accountId: loan.accountId === account.id ? fallback.id : loan.accountId,
      })),
      loanPayments: snap.loanPayments.map((pay) => ({
        ...pay,
        accountId: pay.accountId === account.id ? fallback.id : pay.accountId,
      })),
    };
  },

  saveCategory(snap: LocalStoreSnapshot, input: Omit<CategoryEntity, 'userId'>): LocalStoreSnapshot {
    const id = input.id.trim() || makeShortId('cat');
    const cleanType =
      input.type === TransactionType.INCOME
        ? TransactionType.INCOME
        : TransactionType.EXPENSE;
    const clean: CategoryEntity = {
      ...input,
      id,
      userId: LOCAL_USER_ID,
      name: input.name.trim().slice(0, 100),
      iconKey: (input.iconKey || 'category').slice(0, 60),
      type: cleanType,
      monthlyBudget:
        cleanType === TransactionType.EXPENSE ? Math.max(0, input.monthlyBudget) : 0,
    };
    const exists = snap.categories.some((c) => c.id === id);
    const nextCategories = exists
      ? snap.categories.map((c) => (c.id === id ? clean : c))
      : [...snap.categories, clean];
    return { ...snap, categories: nextCategories };
  },

  updateCategoryBudget(
    snap: LocalStoreSnapshot,
    categoryId: string,
    newBudget: number,
  ): LocalStoreSnapshot {
    return {
      ...snap,
      categories: snap.categories.map((c) =>
        c.id === categoryId ? { ...c, monthlyBudget: Math.max(0, newBudget) } : c,
      ),
    };
  },

  deleteCategorySafely(
    snap: LocalStoreSnapshot,
    category: CategoryEntity,
  ): LocalStoreSnapshot {
    const matching = snap.categories.filter((c) => c.type === category.type);
    if (matching.length <= 1) {
      throw new Error('Debe existir al menos una categoría de este tipo.');
    }
    const fallback =
      matching.find((c) => c.id !== category.id && c.defaultCategory) ??
      matching.find((c) => c.id !== category.id)!;

    return {
      ...snap,
      categories: snap.categories.filter((c) => c.id !== category.id),
      transactions: snap.transactions.map((tx) =>
        tx.categoryId === category.id ? { ...tx, categoryId: fallback.id } : tx,
      ),
      loans: snap.loans.map((loan) => {
        if (
          category.type === TransactionType.INCOME &&
          loan.incomeCategoryId === category.id
        ) {
          return { ...loan, incomeCategoryId: fallback.id };
        }
        if (
          category.type === TransactionType.EXPENSE &&
          loan.expenseCategoryId === category.id
        ) {
          return { ...loan, expenseCategoryId: fallback.id };
        }
        return loan;
      }),
      loanPayments: snap.loanPayments.map((pay) =>
        pay.categoryId === category.id ? { ...pay, categoryId: fallback.id } : pay,
      ),
    };
  },

  saveTransaction(
    snap: LocalStoreSnapshot,
    input: Omit<TransactionEntity, 'userId'>,
  ): LocalStoreSnapshot {
    const id = input.id.trim() || makeShortId('tx');
    const clean: TransactionEntity = {
      ...input,
      id,
      userId: LOCAL_USER_ID,
      title: input.title.trim().slice(0, 150),
      notes: input.notes.trim().slice(0, 500),
      timestamp: Math.max(0, input.timestamp),
    };
    const exists = snap.transactions.some((t) => t.id === id);
    const nextTransactions = exists
      ? snap.transactions.map((t) => (t.id === id ? clean : t))
      : [...snap.transactions, clean];
    return { ...snap, transactions: nextTransactions };
  },

  deleteTransaction(snap: LocalStoreSnapshot, id: string): LocalStoreSnapshot {
    return {
      ...snap,
      transactions: snap.transactions.filter((t) => t.id !== id),
    };
  },

  saveLoan(
    snap: LocalStoreSnapshot,
    loan: Omit<LoanEntity, 'userId' | 'settled'>,
    recordAccountMovement: boolean,
  ): LocalStoreSnapshot {
    const docId = loan.id.trim() || makeShortId('loan');
    const accounts = snap.accounts;
    const categories = snap.categories;
    const safeAccountId =
      (loan.accountId && accounts.some((a) => a.id === loan.accountId)
        ? loan.accountId
        : accounts[0]?.id) ?? null;

    const isReceived = loan.direction === LoanDirection.RECEIVED;

    const safeIncomeCategoryId = isReceived
      ? (loan.incomeCategoryId &&
        categories.some(
          (c) => c.id === loan.incomeCategoryId && c.type === TransactionType.INCOME,
        )
          ? loan.incomeCategoryId
          : categories.find(
              (c) =>
                c.type === TransactionType.INCOME &&
                c.name.toLowerCase() === 'préstamo recibido',
            )?.id ??
            categories.find((c) => c.type === TransactionType.INCOME)?.id ??
            null)
      : null;

    const safeExpenseCategoryId = !isReceived
      ? (loan.expenseCategoryId &&
        categories.some(
          (c) => c.id === loan.expenseCategoryId && c.type === TransactionType.EXPENSE,
        )
          ? loan.expenseCategoryId
          : categories.find(
              (c) =>
                c.type === TransactionType.EXPENSE &&
                c.name.toLowerCase() === 'préstamo otorgado',
            )?.id ??
            categories.find((c) => c.type === TransactionType.EXPENSE)?.id ??
            null)
      : null;

    const existingLoan = snap.loans.find((l) => l.id === docId);
    const existingPayments = snap.loanPayments.filter((p) => p.loanId === docId);
    const effectivePaid =
      existingPayments.length > 0
        ? Math.max(
            0,
            existingPayments.reduce((s, p) => s + p.amount, 0),
          )
        : Math.min(Math.max(0, loan.paidAmount), loan.principalAmount);

    const existingTxId =
      (loan.transactionId && loan.transactionId.trim()) ||
      (existingLoan?.transactionId && existingLoan.transactionId.trim()) ||
      null;

    let nextTransactions = snap.transactions;
    let updatedTxId: string | null = null;

    if (recordAccountMovement && safeAccountId) {
      const txType = isReceived ? TransactionType.INCOME : TransactionType.EXPENSE;
      const txCategoryId = isReceived ? safeIncomeCategoryId : safeExpenseCategoryId;
      if (txCategoryId) {
        const txId = existingTxId ?? makeShortId('tx');
        const txTitle = isReceived
          ? `Préstamo recibido: ${loan.personName.trim()}`
          : `Préstamo otorgado: ${loan.personName.trim()}`;
        const txEntity: TransactionEntity = {
          id: txId,
          userId: LOCAL_USER_ID,
          title: txTitle.slice(0, 150),
          amount: loan.principalAmount,
          type: txType,
          categoryId: txCategoryId,
          accountId: safeAccountId,
          destinationAccountId: null,
          timestamp: Math.max(0, loan.loanDate),
          notes: loan.notes.trim().slice(0, 500),
        };
        nextTransactions = nextTransactions.some((t) => t.id === txId)
          ? nextTransactions.map((t) => (t.id === txId ? txEntity : t))
          : [...nextTransactions, txEntity];
        updatedTxId = txId;
      } else {
        updatedTxId = existingTxId;
      }
    } else if (existingTxId) {
      nextTransactions = nextTransactions.filter((t) => t.id !== existingTxId);
      updatedTxId = null;
    }

    const settled = effectivePaid >= loan.principalAmount - 0.005;
    const normalized: LoanEntity = {
      ...loan,
      id: docId,
      userId: LOCAL_USER_ID,
      personName: loan.personName.trim().slice(0, 120),
      paidAmount: effectivePaid,
      loanDate: Math.max(0, loan.loanDate),
      notes: loan.notes.trim().slice(0, 500),
      settled,
      accountId: safeAccountId,
      incomeCategoryId: safeIncomeCategoryId,
      expenseCategoryId: safeExpenseCategoryId,
      transactionId: updatedTxId,
    };

    const nextLoans = snap.loans.some((l) => l.id === docId)
      ? snap.loans.map((l) => (l.id === docId ? normalized : l))
      : [...snap.loans, normalized];

    return {
      ...snap,
      loans: nextLoans,
      transactions: nextTransactions,
    };
  },

  saveLoanPayment(
    snap: LocalStoreSnapshot,
    params: {
      loan: LoanEntity;
      paymentId: string;
      amount: number;
      timestamp: number;
      accountId: string | null;
      categoryId: string | null;
      note: string;
    },
  ): LocalStoreSnapshot {
    const { loan, paymentId, amount, timestamp, accountId, categoryId, note } = params;
    if (amount <= 0) {
      throw new Error('El abono debe ser mayor a cero.');
    }

    const accounts = snap.accounts;
    const categories = snap.categories;
    const isReceivedLoan = loan.direction === LoanDirection.RECEIVED;
    const txType = isReceivedLoan ? TransactionType.EXPENSE : TransactionType.INCOME;

    const safeAccountId =
      (accountId && accounts.some((a) => a.id === accountId) ? accountId : null) ??
      (loan.accountId && accounts.some((a) => a.id === loan.accountId)
        ? loan.accountId
        : null) ??
      accounts[0]?.id ??
      null;

    const preferredLoanCatId = isReceivedLoan
      ? loan.expenseCategoryId
      : loan.incomeCategoryId;

    const safeCategoryId =
      (categoryId &&
      categories.some((c) => c.id === categoryId && c.type === txType)
        ? categoryId
        : null) ??
      (preferredLoanCatId &&
      categories.some((c) => c.id === preferredLoanCatId && c.type === txType)
        ? preferredLoanCatId
        : null) ??
      categories.find(
        (c) =>
          c.type === txType && c.name.toLowerCase() === 'pago de préstamos',
      )?.id ??
      categories.find(
        (c) => c.type === txType && c.name.toLowerCase().includes('préstamo'),
      )?.id ??
      categories.find((c) => c.type === txType)?.id ??
      null;

    const oldPayment = paymentId
      ? snap.loanPayments.find((p) => p.id === paymentId)
      : undefined;
    const finalPayId = paymentId.trim() || makeShortId('pay');

    const txTitle = isReceivedLoan
      ? `Pago préstamo: ${loan.personName}`
      : `Cobro préstamo: ${loan.personName}`;

    let nextTransactions = snap.transactions;
    let linkedTxId: string | null = oldPayment?.transactionId ?? null;

    if (safeAccountId && safeCategoryId) {
      const txId =
        (oldPayment?.transactionId && oldPayment.transactionId.trim()) ||
        makeShortId('tx');
      const tx: TransactionEntity = {
        id: txId,
        userId: LOCAL_USER_ID,
        title: txTitle.slice(0, 150),
        amount,
        type: txType,
        categoryId: safeCategoryId,
        accountId: safeAccountId,
        destinationAccountId: null,
        timestamp: Math.max(0, timestamp),
        notes: note.trim().slice(0, 500),
      };
      nextTransactions = nextTransactions.some((t) => t.id === txId)
        ? nextTransactions.map((t) => (t.id === txId ? tx : t))
        : [...nextTransactions, tx];
      linkedTxId = txId;
    }

    const paymentEntity: LoanPaymentEntity = {
      id: finalPayId,
      userId: LOCAL_USER_ID,
      loanId: loan.id,
      amount,
      timestamp: Math.max(0, timestamp),
      note: note.trim().slice(0, 500),
      accountId: safeAccountId,
      categoryId: safeCategoryId,
      transactionId: linkedTxId,
    };

    const nextPayments = snap.loanPayments.some((p) => p.id === finalPayId)
      ? snap.loanPayments.map((p) => (p.id === finalPayId ? paymentEntity : p))
      : [...snap.loanPayments, paymentEntity];

    const allForLoan = nextPayments.filter((p) => p.loanId === loan.id);
    const newPaid = Math.min(
      loan.principalAmount,
      Math.max(
        0,
        allForLoan.reduce((s, p) => s + p.amount, 0),
      ),
    );
    const settled = newPaid >= loan.principalAmount - 0.005;

    const nextLoans = snap.loans.map((l) =>
      l.id === loan.id ? { ...l, paidAmount: newPaid, settled } : l,
    );

    return {
      ...snap,
      transactions: nextTransactions,
      loanPayments: nextPayments,
      loans: nextLoans,
    };
  },

  deleteLoanPayment(
    snap: LocalStoreSnapshot,
    payment: LoanPaymentEntity,
  ): LocalStoreSnapshot {
    const nextTx = payment.transactionId
      ? snap.transactions.filter((t) => t.id !== payment.transactionId)
      : snap.transactions;
    const nextPayments = snap.loanPayments.filter((p) => p.id !== payment.id);
    const nextLoans = snap.loans.map((loan) => {
      if (loan.id !== payment.loanId) return loan;
      const newPaid = Math.max(0, loan.paidAmount - payment.amount);
      return {
        ...loan,
        paidAmount: newPaid,
        settled: newPaid >= loan.principalAmount - 0.005,
      };
    });
    return {
      ...snap,
      transactions: nextTx,
      loanPayments: nextPayments,
      loans: nextLoans,
    };
  },

  toggleLoanSettled(snap: LocalStoreSnapshot, loan: LoanEntity): LocalStoreSnapshot {
    const nextSettled = !loan.settled;
    const nextPaid = nextSettled
      ? loan.principalAmount
      : (() => {
          const pays = snap.loanPayments.filter((p) => p.loanId === loan.id);
          if (pays.length > 0) {
            return Math.min(
              loan.principalAmount,
              pays.reduce((s, p) => s + p.amount, 0),
            );
          }
          return Math.min(loan.principalAmount, loan.paidAmount);
        })();
    return {
      ...snap,
      loans: snap.loans.map((l) =>
        l.id === loan.id ? { ...l, settled: nextSettled, paidAmount: nextPaid } : l,
      ),
    };
  },

  deleteLoan(snap: LocalStoreSnapshot, loanId: string): LocalStoreSnapshot {
    const loan = snap.loans.find((l) => l.id === loanId);
    const payments = snap.loanPayments.filter((p) => p.loanId === loanId);
    const txIds = new Set<string>();
    if (loan?.transactionId) txIds.add(loan.transactionId);
    for (const p of payments) {
      if (p.transactionId) txIds.add(p.transactionId);
    }
    return {
      ...snap,
      loans: snap.loans.filter((l) => l.id !== loanId),
      loanPayments: snap.loanPayments.filter((p) => p.loanId !== loanId),
      transactions: snap.transactions.filter((t) => !txIds.has(t.id)),
    };
  },

  buildBackupPayload(
    snap: LocalStoreSnapshot,
    revision: number,
    currencySymbol: string,
    themeMode: ThemeMode,
  ): SaldoBackupPayload {
    const now = Date.now();
    const accMap = new Map(snap.accounts.map((a, idx) => [a.id, idx + 1]));
    const catMap = new Map(snap.categories.map((c, idx) => [c.id, idx + 1]));
    const txMap = new Map(snap.transactions.map((t, idx) => [t.id, idx + 1]));
    const loanMap = new Map(snap.loans.map((l, idx) => [l.id, idx + 1]));

    return {
      schemaVersion: 5,
      revision,
      exportedAt: now,
      updatedAt: now,
      lastModifiedBy: 'Nivia Web',
      currencySymbol,
      themeMode,
      accounts: snap.accounts.map((a) => ({
        id: accMap.get(a.id) ?? 1,
        name: a.name,
        accountType: a.accountType,
        initialBalance: a.initialBalance,
        colorHex: a.colorHex,
        iconKey: a.iconKey,
        isDefault: a.defaultAccount,
        createdAt: now,
      })),
      categories: snap.categories.map((c) => ({
        id: catMap.get(c.id) ?? 1,
        name: c.name,
        colorHex: c.colorHex,
        iconKey: c.iconKey,
        type: c.type,
        monthlyBudget: c.monthlyBudget,
        isDefault: c.defaultCategory,
        createdAt: now,
      })),
      transactions: snap.transactions.map((t) => ({
        id: txMap.get(t.id) ?? 1,
        title: t.title,
        amount: t.amount,
        type: t.type,
        categoryId: t.categoryId ? (catMap.get(t.categoryId) ?? null) : null,
        accountId: accMap.get(t.accountId) ?? 1,
        destinationAccountId: t.destinationAccountId
          ? (accMap.get(t.destinationAccountId) ?? null)
          : null,
        timestamp: t.timestamp,
        notes: t.notes,
      })),
      loans: snap.loans.map((l) => ({
        id: loanMap.get(l.id) ?? 1,
        personName: l.personName,
        direction: l.direction,
        principalAmount: l.principalAmount,
        paidAmount: l.paidAmount,
        createdAt: l.loanDate,
        dueDate: l.dueDate,
        notes: l.notes,
        isSettled: l.settled,
        accountId: l.accountId ? (accMap.get(l.accountId) ?? null) : null,
        incomeCategoryId: l.incomeCategoryId
          ? (catMap.get(l.incomeCategoryId) ?? null)
          : null,
        expenseCategoryId: l.expenseCategoryId
          ? (catMap.get(l.expenseCategoryId) ?? null)
          : null,
        transactionId: l.transactionId
          ? (txMap.get(l.transactionId) ?? null)
          : null,
      })),
      loanPayments: snap.loanPayments.map((p, idx) => ({
        id: idx + 1,
        loanId: loanMap.get(p.loanId) ?? 1,
        amount: p.amount,
        timestamp: p.timestamp,
        note: p.note,
        accountId: p.accountId ? (accMap.get(p.accountId) ?? null) : null,
        categoryId: p.categoryId ? (catMap.get(p.categoryId) ?? null) : null,
        transactionId: p.transactionId
          ? (txMap.get(p.transactionId) ?? null)
          : null,
      })),
    };
  },

  restoreFromBackup(
    snap: LocalStoreSnapshot,
    payload: SaldoBackupPayload,
  ): LocalStoreSnapshot {
    const accIdMap = new Map<number, string>();
    const rawAccounts =
      payload.accounts && payload.accounts.length > 0
        ? payload.accounts
        : DefaultSaldoSeeds.defaultAccounts(LOCAL_USER_ID).map((a, idx) => ({
            id: idx + 1,
            name: a.name,
            accountType: a.accountType,
            initialBalance: a.initialBalance,
            colorHex: a.colorHex,
            iconKey: a.iconKey,
            isDefault: a.defaultAccount,
            createdAt: Date.now(),
          }));

    const accounts: AccountEntity[] = rawAccounts.map((dto) => {
      const docId = `acc_${dto.id}`;
      accIdMap.set(dto.id, docId);
      const validType = Object.values(AccountType).includes(
        dto.accountType as AccountType,
      )
        ? (dto.accountType as AccountType)
        : AccountType.CASH;
      return {
        id: docId,
        userId: LOCAL_USER_ID,
        name: (dto.name || 'Cuenta').slice(0, 100),
        accountType: validType,
        initialBalance: Number(dto.initialBalance) || 0,
        colorHex: Number(dto.colorHex) || 0xff059669,
        iconKey: (dto.iconKey || 'wallet').slice(0, 60),
        defaultAccount: Boolean(dto.isDefault),
      };
    });
    const fallbackAccId = accounts[0].id;

    const catIdMap = new Map<number, string>();
    const categories: CategoryEntity[] = (payload.categories ?? []).map((dto) => {
      const docId = `cat_${dto.id}`;
      catIdMap.set(dto.id, docId);
      const type =
        dto.type === TransactionType.INCOME
          ? TransactionType.INCOME
          : TransactionType.EXPENSE;
      return {
        id: docId,
        userId: LOCAL_USER_ID,
        name: (dto.name || 'Categoría').slice(0, 100),
        colorHex: Number(dto.colorHex) || 0xff059669,
        iconKey: (dto.iconKey || 'category').slice(0, 60),
        type,
        monthlyBudget:
          type === TransactionType.EXPENSE
            ? Math.max(0, Number(dto.monthlyBudget) || 0)
            : 0,
        defaultCategory: Boolean(dto.isDefault),
      };
    });

    const txIdMap = new Map<number, string>();
    const transactions: TransactionEntity[] = (payload.transactions ?? []).map(
      (dto) => {
        const docId = `tx_${dto.id}`;
        txIdMap.set(dto.id, docId);
        const type = Object.values(TransactionType).includes(
          dto.type as TransactionType,
        )
          ? (dto.type as TransactionType)
          : TransactionType.EXPENSE;
        return {
          id: docId,
          userId: LOCAL_USER_ID,
          title: (dto.title || 'Movimiento').slice(0, 150),
          amount: Math.max(0.01, Number(dto.amount) || 0.01),
          type,
          categoryId:
            type === TransactionType.TRANSFER || dto.categoryId == null
              ? null
              : (catIdMap.get(dto.categoryId) ?? null),
          accountId: accIdMap.get(dto.accountId) ?? fallbackAccId,
          destinationAccountId:
            type === TransactionType.TRANSFER
              ? ((dto.destinationAccountId != null
                  ? accIdMap.get(dto.destinationAccountId)
                  : undefined) ?? fallbackAccId)
              : null,
          timestamp: Math.max(0, Number(dto.timestamp) || Date.now()),
          notes: (dto.notes || '').slice(0, 500),
        };
      },
    );

    const loanIdMap = new Map<number, string>();
    const loans: LoanEntity[] = (payload.loans ?? []).map((dto) => {
      const docId = `loan_${dto.id}`;
      loanIdMap.set(dto.id, docId);
      const direction =
        dto.direction === LoanDirection.RECEIVED
          ? LoanDirection.RECEIVED
          : LoanDirection.GRANTED;
      return {
        id: docId,
        userId: LOCAL_USER_ID,
        personName: (dto.personName || 'Persona').slice(0, 120),
        direction,
        principalAmount: Math.max(0.01, Number(dto.principalAmount) || 0.01),
        paidAmount: Math.max(0, Number(dto.paidAmount) || 0),
        loanDate: Math.max(0, Number(dto.createdAt) || Date.now()),
        dueDate: dto.dueDate != null ? Math.max(0, Number(dto.dueDate)) : null,
        notes: (dto.notes || '').slice(0, 500),
        settled: Boolean(dto.isSettled),
        accountId:
          dto.accountId != null ? (accIdMap.get(dto.accountId) ?? null) : null,
        incomeCategoryId:
          dto.incomeCategoryId != null
            ? (catIdMap.get(dto.incomeCategoryId) ?? null)
            : null,
        expenseCategoryId:
          dto.expenseCategoryId != null
            ? (catIdMap.get(dto.expenseCategoryId) ?? null)
            : null,
        transactionId:
          dto.transactionId != null
            ? (txIdMap.get(dto.transactionId) ?? null)
            : null,
      };
    });

    const loanPayments: LoanPaymentEntity[] = [];
    for (const dto of payload.loanPayments ?? []) {
      const mappedLoanId = loanIdMap.get(dto.loanId);
      if (!mappedLoanId) continue;
      loanPayments.push({
        id: `pay_${dto.id}`,
        userId: LOCAL_USER_ID,
        loanId: mappedLoanId,
        amount: Math.max(0.01, Number(dto.amount) || 0.01),
        timestamp: Math.max(0, Number(dto.timestamp) || Date.now()),
        note: (dto.note || '').slice(0, 500),
        accountId:
          dto.accountId != null ? (accIdMap.get(dto.accountId) ?? null) : null,
        categoryId:
          dto.categoryId != null ? (catIdMap.get(dto.categoryId) ?? null) : null,
        transactionId:
          dto.transactionId != null
            ? (txIdMap.get(dto.transactionId) ?? null)
            : null,
      });
    }

    return {
      ...snap,
      accounts,
      categories: categories.length > 0 ? categories : snap.categories,
      transactions,
      loans,
      loanPayments,
    };
  },
};
