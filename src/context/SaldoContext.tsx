import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  AccountEntity,
  AccountItemUi,
  AccountType,
  BudgetHealth,
  CategoryBudgetUi,
  CategoryEntity,
  CategorySliceUi,
  LoanDirection,
  LoanEntity,
  LoanFilter,
  LoanItemUi,
  LoanPaymentEntity,
  MonthlyBarPoint,
  ReminderSettingsUi,
  ReportPeriodPreset,
  SaldoBackupPayload,
  ThemeMode,
  TransactionEntity,
  TransactionFilter,
  TransactionItemUi,
  TransactionType,
  UserSettingsEntity,
} from '../types/saldo';
import {
  loadPreferences,
  loadStoreSnapshot,
  LocalPreferences,
  LocalRepositoryOps,
  LocalStoreSnapshot,
  savePreferences,
  saveStoreSnapshot,
} from '../repositories/localSaldoRepository';
import { FirestoreSaldoRepository } from '../repositories/firestoreSaldoRepository';
import {
  DateRangeUtils,
  FormatUtils,
  MonthYear,
  MonthYearUtils,
  TransactionSearchMatcher,
} from '../utils/format';
import { ReportsCalculator } from '../utils/reportsCalculator';
import { CsvExporter, CsvExportScope, CsvExportScopeMeta } from '../utils/csvExporter';

export interface CloudUserUi {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface SaldoUiState {
  authReady: boolean;
  isAuthBusy: boolean;
  isCloudSyncActive: boolean;
  cloudUser: CloudUserUi | null;
  isOnline: boolean;
  isOfflineLocalMode: boolean;
  guestModeSkipped: boolean;
  selectedMonth: MonthYear;
  reportPreset: ReportPeriodPreset;
  reportStartMillis: number;
  reportEndMillis: number;
  reportPeriodLabel: string;
  themeMode: ThemeMode;
  isDarkTheme: boolean;
  currencySymbol: string;
  searchQuery: string;
  transactionFilter: TransactionFilter;
  selectedCategoryFilterId: string | null;
  selectedAccountFilterId: string | null;
  loanFilter: LoanFilter;
  accounts: AccountItemUi[];
  rawAccounts: AccountEntity[];
  totalAccountsBalance: number;
  categories: CategoryEntity[];
  monthTransactions: TransactionItemUi[];
  allTransactions: TransactionEntity[];
  monthIncome: number;
  monthExpense: number;
  monthNetBalance: number;
  reportIncome: number;
  reportExpense: number;
  reportNetBalance: number;
  reportMovementCount: number;
  reportExpenseCount: number;
  reportIncomeCount: number;
  totalBudgeted: number;
  totalSpentInBudgeted: number;
  categoryBudgets: CategoryBudgetUi[];
  categorySlices: CategorySliceUi[];
  incomeCategorySlices: CategorySliceUi[];
  sixMonthSeries: MonthlyBarPoint[];
  loans: LoanItemUi[];
  totalToCollect: number;
  totalToPay: number;
  reminderSettings: ReminderSettingsUi;
  lastBackupAt: number | null;
  lastBackupRevision: number;
  hasActiveTransactionFilters: boolean;
}

interface SaldoContextValue {
  uiState: SaldoUiState;
  toastMessage: string | null;
  dismissToast: () => void;
  notifyUser: (msg: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  continueOfflineMode: () => void;
  returnToWelcomeScreen: () => void;
  previousMonth: () => void;
  nextMonth: () => void;
  setReportPreset: (preset: ReportPeriodPreset) => void;
  setCustomReportDateRange: (startMillis: number, endMillis: number) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleQuickDarkMode: () => void;
  setCurrencySymbol: (symbol: string) => void;
  setSearchQuery: (query: string) => void;
  setTransactionFilter: (filter: TransactionFilter) => void;
  toggleCategoryFilter: (catId: string) => void;
  toggleAccountFilter: (accId: string) => void;
  clearTransactionFilters: () => void;
  setLoanFilter: (filter: LoanFilter) => void;
  saveAccount: (input: {
    id: string;
    name: string;
    accountType: AccountType;
    initialBalance: number;
    colorHex: number;
    iconKey: string;
  }) => void;
  deleteAccount: (account: AccountEntity) => void;
  saveCategory: (input: {
    id: string;
    name: string;
    colorHex: number;
    iconKey: string;
    type: TransactionType.EXPENSE | TransactionType.INCOME;
    monthlyBudget: number;
  }) => void;
  updateCategoryBudget: (category: CategoryEntity, newBudget: number) => void;
  deleteCategory: (category: CategoryEntity) => void;
  saveTransaction: (input: {
    id: string;
    title: string;
    amount: number;
    type: TransactionType;
    categoryId: string | null;
    accountId: string;
    destinationAccountId: string | null;
    timestamp: number;
    notes: string;
  }) => void;
  deleteTransaction: (id: string) => void;
  saveLoan: (input: {
    id: string;
    personName: string;
    direction: LoanDirection;
    principalAmount: number;
    paidAmount: number;
    loanDate: number;
    dueDate: number | null;
    accountId: string | null;
    incomeCategoryId: string | null;
    expenseCategoryId: string | null;
    transactionId: string | null;
    recordAccountMovement: boolean;
    notes: string;
  }) => void;
  saveLoanPayment: (input: {
    loan: LoanEntity;
    paymentId: string;
    amount: number;
    timestamp: number;
    accountId: string | null;
    categoryId: string | null;
    note: string;
  }) => void;
  deleteLoanPayment: (payment: LoanPaymentEntity) => void;
  toggleLoanSettled: (loan: LoanEntity) => void;
  deleteLoan: (loanId: string) => void;
  exportCsv: (scope: CsvExportScope, mode: 'download' | 'share') => void;
  exportJsonBackup: () => void;
  importJsonBackup: (rawJson: string) => void;
  setReminderEnabled: (enabled: boolean) => void;
  setReminderTime: (hour: number, minute: number) => void;
  setReminderSkipIfLoggedToday: (skip: boolean) => void;
  sendTestReminder: () => void;
}

const SaldoContext = createContext<SaldoContextValue | null>(null);

function createEmptyCloudSnapshot(uid: string): LocalStoreSnapshot {
  return {
    accounts: [],
    categories: [],
    transactions: [],
    loans: [],
    loanPayments: [],
    settings: {
      id: 'preferences',
      userId: uid,
      currencySymbol: '$',
      themeMode: ThemeMode.SYSTEM,
      pcWebAppUrl: '',
    },
  };
}

function isStructuredFirestoreError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  try {
    const parsed = JSON.parse(error.message) as { operationType?: string; error?: string };
    return Boolean(parsed && parsed.operationType && parsed.error);
  } catch {
    return false;
  }
}

export const SaldoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [localSnapshot, setLocalSnapshot] = useState<LocalStoreSnapshot>(() => loadStoreSnapshot());
  const [prefs, setPrefs] = useState<LocalPreferences>(() => loadPreferences());

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthBusy, setIsAuthBusy] = useState(false);

  const [cloudSnapshot, setCloudSnapshot] = useState<LocalStoreSnapshot | null>(null);
  const [cloudSettingsExists, setCloudSettingsExists] = useState(false);
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);

  const localSnapshotRef = useRef(localSnapshot);
  const prefsRef = useRef(prefs);
  localSnapshotRef.current = localSnapshot;
  prefsRef.current = prefs;

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  const [selectedMonth, setSelectedMonth] = useState<MonthYear>(() => MonthYearUtils.current());
  const [reportPreset, setReportPresetState] = useState<ReportPeriodPreset>(ReportPeriodPreset.MONTH);
  const [customStartMillis, setCustomStartMillis] = useState<number>(() =>
    MonthYearUtils.startMillis(MonthYearUtils.current()),
  );
  const [customEndMillis, setCustomEndMillis] = useState<number>(() =>
    MonthYearUtils.endMillis(MonthYearUtils.current()),
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [transactionFilter, setTransactionFilter] = useState<TransactionFilter>(TransactionFilter.ALL);
  const [selectedCategoryFilterId, setSelectedCategoryFilterId] = useState<string | null>(null);
  const [selectedAccountFilterId, setSelectedAccountFilterId] = useState<string | null>(null);
  const [loanFilter, setLoanFilter] = useState<LoanFilter>(LoanFilter.ALL);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notifyUser = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onMediaChange);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      mq.removeEventListener('change', onMediaChange);
    };
  }, []);

  // Listen to Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudSnapshot(null);
        setCloudSettingsExists(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Attach Firestore listeners only when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    let active = true;

    setCloudSnapshot((prev) => prev ?? createEmptyCloudSnapshot(uid));

    void FirestoreSaldoRepository.ensureInitialUserSeed(
      uid,
      localSnapshotRef.current,
      prefsRef.current,
    ).catch((err) => {
      if (!active) return;
      if (isStructuredFirestoreError(err)) {
        setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
      }
    });

    const unsub = FirestoreSaldoRepository.subscribeUserCollections(uid, {
      onAccounts: (accounts) => {
        if (!active) return;
        setCloudSnapshot((prev) => ({
          ...(prev ?? createEmptyCloudSnapshot(uid)),
          accounts,
        }));
      },
      onCategories: (categories) => {
        if (!active) return;
        setCloudSnapshot((prev) => ({
          ...(prev ?? createEmptyCloudSnapshot(uid)),
          categories,
        }));
      },
      onTransactions: (transactions) => {
        if (!active) return;
        setCloudSnapshot((prev) => ({
          ...(prev ?? createEmptyCloudSnapshot(uid)),
          transactions,
        }));
      },
      onLoans: (loans) => {
        if (!active) return;
        setCloudSnapshot((prev) => ({
          ...(prev ?? createEmptyCloudSnapshot(uid)),
          loans,
        }));
      },
      onLoanPayments: (loanPayments) => {
        if (!active) return;
        setCloudSnapshot((prev) => ({
          ...(prev ?? createEmptyCloudSnapshot(uid)),
          loanPayments,
        }));
      },
      onSettings: (settings: UserSettingsEntity | null) => {
        if (!active) return;
        setCloudSettingsExists(Boolean(settings));
        if (settings) {
          setCloudSnapshot((prev) => ({
            ...(prev ?? createEmptyCloudSnapshot(uid)),
            settings,
          }));
          setPrefs((prevPrefs) => {
            const nextPrefs: LocalPreferences = {
              ...prevPrefs,
              currencySymbol: settings.currencySymbol,
              themeMode: settings.themeMode,
              pcWebAppUrl: settings.pcWebAppUrl,
            };
            savePreferences(nextPrefs);
            return nextPrefs;
          });
        }
      },
      onError: (err) => {
        if (!active) return;
        setFatalFirestoreError(err);
      },
    });

    return () => {
      active = false;
      unsub();
    };
  }, [authReady, firebaseUser]);

  const isCloudSyncActive = Boolean(authReady && firebaseUser);
  const snapshot = isCloudSyncActive
    ? (cloudSnapshot ?? createEmptyCloudSnapshot(firebaseUser!.uid))
    : localSnapshot;

  const activeCurrencySymbol = isCloudSyncActive && cloudSnapshot
    ? cloudSnapshot.settings.currencySymbol || prefs.currencySymbol
    : prefs.currencySymbol;
  const activeThemeMode = isCloudSyncActive && cloudSnapshot
    ? cloudSnapshot.settings.themeMode || prefs.themeMode
    : prefs.themeMode;

  const isDarkTheme = useMemo(() => {
    if (activeThemeMode === ThemeMode.DARK) return true;
    if (activeThemeMode === ThemeMode.LIGHT) return false;
    return systemPrefersDark;
  }, [activeThemeMode, systemPrefersDark]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkTheme) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDarkTheme]);

  const commitLocalSnapshot = useCallback(
    (updater: (prev: LocalStoreSnapshot) => LocalStoreSnapshot) => {
      setLocalSnapshot((prev) => {
        const next = updater(prev);
        saveStoreSnapshot(next);
        return next;
      });
    },
    [],
  );

  const commitPrefs = useCallback((updater: (prev: LocalPreferences) => LocalPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      savePreferences(next);
      return next;
    });
  }, []);

  const runCloudOp = useCallback(
    (op: Promise<void>, successMessage?: string) => {
      void op.then(
        () => {
          if (successMessage) notifyUser(successMessage);
        },
        (err) => {
          if (isStructuredFirestoreError(err)) {
            setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
          } else {
            notifyUser(err instanceof Error ? err.message : 'Error al sincronizar con Firebase');
          }
        },
      );
    },
    [notifyUser],
  );

  const signInWithGoogle = useCallback(async () => {
    setIsAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      commitPrefs((p) => ({ ...p, guestModeSkipped: true }));
      notifyUser(
        `Conectado como ${cred.user.email ?? cred.user.displayName ?? 'Google'}`,
      );
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        notifyUser('Inicio de sesión cancelado');
      } else if (code === 'auth/popup-blocked') {
        notifyUser('El navegador bloqueó la ventana de Google. Permite ventanas emergentes.');
      } else {
        notifyUser(
          err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google',
        );
      }
    } finally {
      setIsAuthBusy(false);
    }
  }, [commitPrefs, notifyUser]);

  const signOutGoogle = useCallback(async () => {
    setIsAuthBusy(true);
    try {
      await signOut(auth);
      notifyUser('Sesión cerrada · Modo local activo');
    } catch (err) {
      notifyUser(err instanceof Error ? err.message : 'No se pudo cerrar sesión');
    } finally {
      setIsAuthBusy(false);
    }
  }, [notifyUser]);

  const continueOfflineMode = useCallback(() => {
    commitPrefs((p) => ({ ...p, guestModeSkipped: true }));
  }, [commitPrefs]);

  const returnToWelcomeScreen = useCallback(() => {
    commitPrefs((p) => ({ ...p, guestModeSkipped: false }));
  }, [commitPrefs]);

  const previousMonth = useCallback(() => {
    setSelectedMonth((m) => MonthYearUtils.previous(m, 1));
  }, []);

  const nextMonth = useCallback(() => {
    setSelectedMonth((m) => MonthYearUtils.next(m));
  }, []);

  const setReportPreset = useCallback((preset: ReportPeriodPreset) => {
    setReportPresetState(preset);
    if (preset === ReportPeriodPreset.CUSTOM) {
      const [s, e] = DateRangeUtils.lastNDaysRange(30);
      setCustomStartMillis(s);
      setCustomEndMillis(e);
    }
  }, []);

  const setCustomReportDateRange = useCallback((startMillis: number, endMillis: number) => {
    const [s, e] = DateRangeUtils.normalizeRange(startMillis, endMillis);
    setReportPresetState(ReportPeriodPreset.CUSTOM);
    setCustomStartMillis(s);
    setCustomEndMillis(e);
  }, []);

  const syncSettingsToCloud = useCallback(
    (nextTheme: ThemeMode, nextCurrency: string) => {
      if (!firebaseUser) return;
      runCloudOp(
        FirestoreSaldoRepository.saveSettings(
          firebaseUser.uid,
          {
            id: 'preferences',
            userId: firebaseUser.uid,
            currencySymbol: nextCurrency,
            themeMode: nextTheme,
            pcWebAppUrl: prefs.pcWebAppUrl,
          },
          cloudSettingsExists,
        ),
      );
    },
    [firebaseUser, prefs.pcWebAppUrl, cloudSettingsExists, runCloudOp],
  );

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      commitPrefs((p) => ({ ...p, themeMode: mode }));
      syncSettingsToCloud(mode, activeCurrencySymbol);
    },
    [commitPrefs, syncSettingsToCloud, activeCurrencySymbol],
  );

  const toggleQuickDarkMode = useCallback(() => {
    const nextMode = isDarkTheme ? ThemeMode.LIGHT : ThemeMode.DARK;
    commitPrefs((p) => ({ ...p, themeMode: nextMode }));
    syncSettingsToCloud(nextMode, activeCurrencySymbol);
  }, [isDarkTheme, commitPrefs, syncSettingsToCloud, activeCurrencySymbol]);

  const setCurrencySymbol = useCallback(
    (symbol: string) => {
      commitPrefs((p) => ({ ...p, currencySymbol: symbol }));
      syncSettingsToCloud(activeThemeMode, symbol);
    },
    [commitPrefs, syncSettingsToCloud, activeThemeMode],
  );

  const toggleCategoryFilter = useCallback((catId: string) => {
    setSelectedCategoryFilterId((cur) => (cur === catId ? null : catId));
  }, []);

  const toggleAccountFilter = useCallback((accId: string) => {
    setSelectedAccountFilterId((cur) => (cur === accId ? null : accId));
  }, []);

  const clearTransactionFilters = useCallback(() => {
    setSearchQuery('');
    setTransactionFilter(TransactionFilter.ALL);
    setSelectedCategoryFilterId(null);
    setSelectedAccountFilterId(null);
  }, []);

  const saveAccount = useCallback(
    (input: {
      id: string;
      name: string;
      accountType: AccountType;
      initialBalance: number;
      colorHex: number;
      iconKey: string;
    }) => {
      if (firebaseUser) {
        const isExisting = Boolean(
          input.id && snapshot.accounts.some((a) => a.id === input.id),
        );
        const existingDefault = isExisting
          ? snapshot.accounts.find((a) => a.id === input.id)?.defaultAccount ?? false
          : false;
        runCloudOp(
          FirestoreSaldoRepository.saveAccount(
            firebaseUser.uid,
            { ...input, defaultAccount: existingDefault },
            isExisting,
          ),
          isExisting ? 'Cuenta actualizada' : 'Cuenta creada',
        );
        return;
      }

      try {
        commitLocalSnapshot((prev) =>
          LocalRepositoryOps.saveAccount(prev, {
            ...input,
            defaultAccount: false,
          }),
        );
        notifyUser(input.id ? 'Cuenta actualizada' : 'Cuenta creada');
      } catch (err) {
        notifyUser(err instanceof Error ? err.message : 'Error al guardar cuenta');
      }
    },
    [firebaseUser, snapshot.accounts, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const deleteAccount = useCallback(
    (account: AccountEntity) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.deleteAccountSafely(
            firebaseUser.uid,
            account,
            snapshot,
          ),
          'Cuenta eliminada',
        );
        setSelectedAccountFilterId((cur) => (cur === account.id ? null : cur));
        return;
      }

      try {
        commitLocalSnapshot((prev) => LocalRepositoryOps.deleteAccountSafely(prev, account));
        setSelectedAccountFilterId((cur) => (cur === account.id ? null : cur));
        notifyUser('Cuenta eliminada');
      } catch (err) {
        notifyUser(err instanceof Error ? err.message : 'No se pudo eliminar la cuenta');
      }
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const saveCategory = useCallback(
    (input: {
      id: string;
      name: string;
      colorHex: number;
      iconKey: string;
      type: TransactionType.EXPENSE | TransactionType.INCOME;
      monthlyBudget: number;
    }) => {
      if (firebaseUser) {
        const isExisting = Boolean(
          input.id && snapshot.categories.some((c) => c.id === input.id),
        );
        const existingDefault = isExisting
          ? snapshot.categories.find((c) => c.id === input.id)?.defaultCategory ?? false
          : false;
        runCloudOp(
          FirestoreSaldoRepository.saveCategory(
            firebaseUser.uid,
            { ...input, defaultCategory: existingDefault },
            isExisting,
          ),
          isExisting ? 'Categoría actualizada' : 'Categoría creada',
        );
        return;
      }

      try {
        commitLocalSnapshot((prev) =>
          LocalRepositoryOps.saveCategory(prev, {
            ...input,
            defaultCategory: false,
          }),
        );
        notifyUser(input.id ? 'Categoría actualizada' : 'Categoría creada');
      } catch (err) {
        notifyUser(err instanceof Error ? err.message : 'Error al guardar categoría');
      }
    },
    [firebaseUser, snapshot.categories, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const updateCategoryBudget = useCallback(
    (category: CategoryEntity, newBudget: number) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.updateCategoryBudget(
            firebaseUser.uid,
            category.id,
            newBudget,
          ),
          'Presupuesto actualizado',
        );
        return;
      }

      commitLocalSnapshot((prev) =>
        LocalRepositoryOps.updateCategoryBudget(prev, category.id, newBudget),
      );
      notifyUser('Presupuesto actualizado');
    },
    [firebaseUser, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const deleteCategory = useCallback(
    (category: CategoryEntity) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.deleteCategorySafely(
            firebaseUser.uid,
            category,
            snapshot,
          ),
          'Categoría eliminada',
        );
        setSelectedCategoryFilterId((cur) => (cur === category.id ? null : cur));
        return;
      }

      try {
        commitLocalSnapshot((prev) =>
          LocalRepositoryOps.deleteCategorySafely(prev, category),
        );
        setSelectedCategoryFilterId((cur) => (cur === category.id ? null : cur));
        notifyUser('Categoría eliminada');
      } catch (err) {
        notifyUser(err instanceof Error ? err.message : 'No se pudo eliminar la categoría');
      }
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const saveTransaction = useCallback(
    (input: {
      id: string;
      title: string;
      amount: number;
      type: TransactionType;
      categoryId: string | null;
      accountId: string;
      destinationAccountId: string | null;
      timestamp: number;
      notes: string;
    }) => {
      if (firebaseUser) {
        const isExisting = Boolean(
          input.id && snapshot.transactions.some((t) => t.id === input.id),
        );
        runCloudOp(
          FirestoreSaldoRepository.saveTransaction(firebaseUser.uid, input, isExisting),
          isExisting ? 'Movimiento actualizado' : 'Movimiento registrado',
        );
        commitPrefs((p) => ({
          ...p,
          reminder: {
            ...p.reminder,
            lastLoggedTransactionAt: Math.max(
              p.reminder.lastLoggedTransactionAt,
              Date.now(),
            ),
          },
        }));
        return;
      }

      try {
        commitLocalSnapshot((prev) => LocalRepositoryOps.saveTransaction(prev, input));
        commitPrefs((p) => ({
          ...p,
          reminder: {
            ...p.reminder,
            lastLoggedTransactionAt: Math.max(
              p.reminder.lastLoggedTransactionAt,
              Date.now(),
            ),
          },
        }));
        notifyUser(input.id ? 'Movimiento actualizado' : 'Movimiento registrado');
      } catch (err) {
        notifyUser(err instanceof Error ? err.message : 'Error al guardar movimiento');
      }
    },
    [
      firebaseUser,
      snapshot.transactions,
      runCloudOp,
      commitLocalSnapshot,
      commitPrefs,
      notifyUser,
    ],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.deleteTransaction(firebaseUser.uid, id),
          'Movimiento eliminado',
        );
        return;
      }

      commitLocalSnapshot((prev) => LocalRepositoryOps.deleteTransaction(prev, id));
      notifyUser('Movimiento eliminado');
    },
    [firebaseUser, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const saveLoan = useCallback(
    (input: {
      id: string;
      personName: string;
      direction: LoanDirection;
      principalAmount: number;
      paidAmount: number;
      loanDate: number;
      dueDate: number | null;
      accountId: string | null;
      incomeCategoryId: string | null;
      expenseCategoryId: string | null;
      transactionId: string | null;
      recordAccountMovement: boolean;
      notes: string;
    }) => {
      const { recordAccountMovement, ...loanData } = input;
      if (firebaseUser) {
        const isExisting = Boolean(
          input.id && snapshot.loans.some((l) => l.id === input.id),
        );
        runCloudOp(
          FirestoreSaldoRepository.saveLoan(
            firebaseUser.uid,
            snapshot,
            loanData,
            recordAccountMovement,
          ),
          isExisting ? 'Préstamo actualizado' : 'Préstamo registrado',
        );
        return;
      }

      commitLocalSnapshot((prev) =>
        LocalRepositoryOps.saveLoan(prev, loanData, recordAccountMovement),
      );
      notifyUser(input.id ? 'Préstamo actualizado' : 'Préstamo registrado');
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const saveLoanPayment = useCallback(
    (input: {
      loan: LoanEntity;
      paymentId: string;
      amount: number;
      timestamp: number;
      accountId: string | null;
      categoryId: string | null;
      note: string;
    }) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.saveLoanPayment(firebaseUser.uid, snapshot, input),
          input.paymentId ? 'Abono actualizado' : 'Abono registrado',
        );
        return;
      }

      try {
        commitLocalSnapshot((prev) => LocalRepositoryOps.saveLoanPayment(prev, input));
        notifyUser(input.paymentId ? 'Abono actualizado' : 'Abono registrado');
      } catch (err) {
        notifyUser(err instanceof Error ? err.message : 'Error al guardar abono');
      }
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const deleteLoanPayment = useCallback(
    (payment: LoanPaymentEntity) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.deleteLoanPayment(
            firebaseUser.uid,
            snapshot,
            payment,
          ),
          'Abono eliminado',
        );
        return;
      }

      commitLocalSnapshot((prev) => LocalRepositoryOps.deleteLoanPayment(prev, payment));
      notifyUser('Abono eliminado');
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const toggleLoanSettled = useCallback(
    (loan: LoanEntity) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.toggleLoanSettled(firebaseUser.uid, snapshot, loan),
          loan.settled ? 'Préstamo reabierto' : 'Préstamo marcado como saldado',
        );
        return;
      }

      commitLocalSnapshot((prev) => LocalRepositoryOps.toggleLoanSettled(prev, loan));
      notifyUser(loan.settled ? 'Préstamo reabierto' : 'Préstamo marcado como saldado');
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const deleteLoan = useCallback(
    (loanId: string) => {
      if (firebaseUser) {
        runCloudOp(
          FirestoreSaldoRepository.deleteLoan(firebaseUser.uid, snapshot, loanId),
          'Préstamo eliminado',
        );
        return;
      }

      commitLocalSnapshot((prev) => LocalRepositoryOps.deleteLoan(prev, loanId));
      notifyUser('Préstamo eliminado');
    },
    [firebaseUser, snapshot, runCloudOp, commitLocalSnapshot, notifyUser],
  );

  const reportRange = useMemo(() => {
    switch (reportPreset) {
      case ReportPeriodPreset.MONTH:
        return {
          start: MonthYearUtils.startMillis(selectedMonth),
          end: MonthYearUtils.endMillis(selectedMonth),
          label: MonthYearUtils.formattedTitle(selectedMonth),
          anchorMonth: selectedMonth,
        };
      case ReportPeriodPreset.LAST_7_DAYS: {
        const [s, e] = DateRangeUtils.lastNDaysRange(7);
        return {
          start: s,
          end: e,
          label: 'Últimos 7 días',
          anchorMonth: MonthYearUtils.fromMillis(e),
        };
      }
      case ReportPeriodPreset.LAST_30_DAYS: {
        const [s, e] = DateRangeUtils.lastNDaysRange(30);
        return {
          start: s,
          end: e,
          label: 'Últimos 30 días',
          anchorMonth: MonthYearUtils.fromMillis(e),
        };
      }
      case ReportPeriodPreset.THIS_YEAR: {
        const [s, e] = DateRangeUtils.thisYearRange();
        return {
          start: s,
          end: e,
          label: `Año ${new Date().getFullYear()}`,
          anchorMonth: MonthYearUtils.fromMillis(e),
        };
      }
      case ReportPeriodPreset.CUSTOM: {
        const [s, e] = DateRangeUtils.normalizeRange(customStartMillis, customEndMillis);
        return {
          start: s,
          end: e,
          label: DateRangeUtils.formatRangeLabel(s, e),
          anchorMonth: MonthYearUtils.fromMillis(e),
        };
      }
    }
  }, [reportPreset, selectedMonth, customStartMillis, customEndMillis]);

  const uiState = useMemo<SaldoUiState>(() => {
    const sortedAccounts = [...snapshot.accounts].sort((a, b) => {
      if (a.defaultAccount !== b.defaultAccount) return a.defaultAccount ? -1 : 1;
      return a.name.localeCompare(b.name, 'es');
    });

    const sortedCategories = [...snapshot.categories].sort((a, b) => {
      if (a.type !== b.type) return a.type.localeCompare(b.type);
      return a.name.localeCompare(b.name, 'es');
    });

    const sortedTransactions = [...snapshot.transactions].sort(
      (a, b) => b.timestamp - a.timestamp,
    );

    const accountMap = new Map(sortedAccounts.map((a) => [a.id, a]));
    const categoryMap = new Map(sortedCategories.map((c) => [c.id, c]));

    const monthStart = MonthYearUtils.startMillis(selectedMonth);
    const monthEnd = MonthYearUtils.endMillis(selectedMonth);
    const monthTxAll = sortedTransactions.filter(
      (tx) => tx.timestamp >= monthStart && tx.timestamp <= monthEnd,
    );

    const accountItems: AccountItemUi[] = sortedAccounts.map((acc) => {
      let inc = 0;
      let exp = 0;
      let trIn = 0;
      let trOut = 0;
      let mInc = 0;
      let mExp = 0;

      for (const tx of sortedTransactions) {
        const inMonth = tx.timestamp >= monthStart && tx.timestamp <= monthEnd;
        if (tx.type === TransactionType.INCOME && tx.accountId === acc.id) {
          inc += tx.amount;
          if (inMonth) mInc += tx.amount;
        } else if (tx.type === TransactionType.EXPENSE && tx.accountId === acc.id) {
          exp += tx.amount;
          if (inMonth) mExp += tx.amount;
        } else if (tx.type === TransactionType.TRANSFER) {
          if (tx.destinationAccountId === acc.id) trIn += tx.amount;
          if (tx.accountId === acc.id) trOut += tx.amount;
        }
      }

      return {
        account: acc,
        currentBalance: acc.initialBalance + inc + trIn - exp - trOut,
        monthIncome: mInc,
        monthExpense: mExp,
      };
    });

    const totalAccountsBalance = accountItems.reduce((s, a) => s + a.currentBalance, 0);

    const filteredMonthTxs = monthTxAll
      .filter((tx) => {
        if (transactionFilter === TransactionFilter.EXPENSES && tx.type !== TransactionType.EXPENSE) {
          return false;
        }
        if (transactionFilter === TransactionFilter.INCOMES && tx.type !== TransactionType.INCOME) {
          return false;
        }
        if (
          transactionFilter === TransactionFilter.TRANSFERS &&
          tx.type !== TransactionType.TRANSFER
        ) {
          return false;
        }
        if (selectedCategoryFilterId && tx.categoryId !== selectedCategoryFilterId) {
          return false;
        }
        if (
          selectedAccountFilterId &&
          tx.accountId !== selectedAccountFilterId &&
          tx.destinationAccountId !== selectedAccountFilterId
        ) {
          return false;
        }
        const catName = tx.categoryId ? categoryMap.get(tx.categoryId)?.name : undefined;
        const srcName = accountMap.get(tx.accountId)?.name;
        const dstName = tx.destinationAccountId
          ? accountMap.get(tx.destinationAccountId)?.name
          : undefined;
        return TransactionSearchMatcher.matches(tx, catName, srcName, dstName, searchQuery);
      })
      .map(
        (tx): TransactionItemUi => ({
          transaction: tx,
          category: tx.categoryId ? (categoryMap.get(tx.categoryId) ?? null) : null,
          account: accountMap.get(tx.accountId) ?? null,
          destinationAccount: tx.destinationAccountId
            ? (accountMap.get(tx.destinationAccountId) ?? null)
            : null,
        }),
      );

    const monthIncome = monthTxAll
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((s, t) => s + t.amount, 0);
    const monthExpense = monthTxAll
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((s, t) => s + t.amount, 0);

    const spentByCategory = new Map<string, number>();
    for (const tx of monthTxAll) {
      if (tx.type === TransactionType.EXPENSE && tx.categoryId) {
        spentByCategory.set(
          tx.categoryId,
          (spentByCategory.get(tx.categoryId) ?? 0) + tx.amount,
        );
      }
    }

    const expenseCategories = sortedCategories.filter(
      (c) => c.type === TransactionType.EXPENSE,
    );
    const categoryBudgets: CategoryBudgetUi[] = expenseCategories.map((cat) => {
      const spent = spentByCategory.get(cat.id) ?? 0;
      const limit = cat.monthlyBudget;
      const ratio = limit > 0 ? Math.min(1, Math.max(0, spent / limit)) : 0;
      const health =
        limit <= 0
          ? BudgetHealth.NO_LIMIT
          : spent >= limit
            ? BudgetHealth.EXCEEDED
            : spent / limit >= 0.75
              ? BudgetHealth.CAUTION
              : BudgetHealth.HEALTHY;
      return {
        category: cat,
        spentAmount: spent,
        remainingAmount: limit > 0 ? limit - spent : 0,
        progressRatio: ratio,
        health,
      };
    });

    const totalBudgeted = expenseCategories
      .filter((c) => c.monthlyBudget > 0)
      .reduce((s, c) => s + c.monthlyBudget, 0);
    const totalSpentInBudgeted = categoryBudgets
      .filter((b) => b.category.monthlyBudget > 0)
      .reduce((s, b) => s + b.spentAmount, 0);

    const reportSummary = ReportsCalculator.calculateForRange(
      reportRange.start,
      reportRange.end,
      reportRange.anchorMonth,
      sortedTransactions,
      categoryMap,
    );

    const paymentsByLoan = new Map<string, LoanPaymentEntity[]>();
    const sortedPayments = [...snapshot.loanPayments].sort(
      (a, b) => b.timestamp - a.timestamp,
    );
    for (const p of sortedPayments) {
      const list = paymentsByLoan.get(p.loanId);
      if (list) list.push(p);
      else paymentsByLoan.set(p.loanId, [p]);
    }

    const sortedLoans = [...snapshot.loans].sort((a, b) => {
      if (a.settled !== b.settled) return a.settled ? 1 : -1;
      return b.loanDate - a.loanDate;
    });

    const totalToCollect = sortedLoans
      .filter((l) => l.direction === LoanDirection.GRANTED && !l.settled)
      .reduce((s, l) => s + Math.max(0, l.principalAmount - l.paidAmount), 0);
    const totalToPay = sortedLoans
      .filter((l) => l.direction === LoanDirection.RECEIVED && !l.settled)
      .reduce((s, l) => s + Math.max(0, l.principalAmount - l.paidAmount), 0);

    const loanItems: LoanItemUi[] = sortedLoans
      .filter((loan) => {
        if (loanFilter === LoanFilter.ALL) return true;
        if (loanFilter === LoanFilter.GRANTED) {
          return loan.direction === LoanDirection.GRANTED && !loan.settled;
        }
        if (loanFilter === LoanFilter.RECEIVED) {
          return loan.direction === LoanDirection.RECEIVED && !loan.settled;
        }
        return loan.settled;
      })
      .map((loan) => {
        const remaining = Math.max(0, loan.principalAmount - loan.paidAmount);
        const ratio =
          loan.principalAmount > 0
            ? Math.min(1, Math.max(0, loan.paidAmount / loan.principalAmount))
            : 1;
        return {
          loan,
          remainingAmount: remaining,
          progressRatio: ratio,
          payments: paymentsByLoan.get(loan.id) ?? [],
          accountName: loan.accountId ? (accountMap.get(loan.accountId)?.name ?? null) : null,
          incomeCategoryName: loan.incomeCategoryId
            ? (categoryMap.get(loan.incomeCategoryId)?.name ?? null)
            : null,
          expenseCategoryName: loan.expenseCategoryId
            ? (categoryMap.get(loan.expenseCategoryId)?.name ?? null)
            : null,
        };
      });

    return {
      authReady,
      isAuthBusy,
      isCloudSyncActive,
      cloudUser: firebaseUser
        ? {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          }
        : null,
      isOnline,
      isOfflineLocalMode: !isCloudSyncActive,
      guestModeSkipped: prefs.guestModeSkipped || isCloudSyncActive,
      selectedMonth,
      reportPreset,
      reportStartMillis: reportRange.start,
      reportEndMillis: reportRange.end,
      reportPeriodLabel: reportRange.label,
      themeMode: activeThemeMode,
      isDarkTheme,
      currencySymbol: activeCurrencySymbol,
      searchQuery,
      transactionFilter,
      selectedCategoryFilterId,
      selectedAccountFilterId,
      loanFilter,
      accounts: accountItems,
      rawAccounts: sortedAccounts,
      totalAccountsBalance,
      categories: sortedCategories,
      monthTransactions: filteredMonthTxs,
      allTransactions: sortedTransactions,
      monthIncome,
      monthExpense,
      monthNetBalance: monthIncome - monthExpense,
      reportIncome: reportSummary.monthIncome,
      reportExpense: reportSummary.monthExpense,
      reportNetBalance: reportSummary.monthNetBalance,
      reportMovementCount: reportSummary.movementCount,
      reportExpenseCount: reportSummary.expenseCount,
      reportIncomeCount: reportSummary.incomeCount,
      totalBudgeted,
      totalSpentInBudgeted,
      categoryBudgets,
      categorySlices: reportSummary.expenseSlices,
      incomeCategorySlices: reportSummary.incomeSlices,
      sixMonthSeries: reportSummary.sixMonthSeries,
      loans: loanItems,
      totalToCollect,
      totalToPay,
      reminderSettings: prefs.reminder,
      lastBackupAt: prefs.lastBackupAt,
      lastBackupRevision: prefs.lastBackupRevision,
      hasActiveTransactionFilters:
        searchQuery.trim().length > 0 ||
        transactionFilter !== TransactionFilter.ALL ||
        selectedCategoryFilterId !== null ||
        selectedAccountFilterId !== null,
    };
  }, [
    authReady,
    isAuthBusy,
    isCloudSyncActive,
    firebaseUser,
    snapshot,
    prefs,
    activeThemeMode,
    activeCurrencySymbol,
    isOnline,
    isDarkTheme,
    selectedMonth,
    reportPreset,
    reportRange,
    searchQuery,
    transactionFilter,
    selectedCategoryFilterId,
    selectedAccountFilterId,
    loanFilter,
  ]);

  const exportCsv = useCallback(
    (scope: CsvExportScope, mode: 'download' | 'share') => {
      const content = CsvExporter.buildCsvContent({
        scope,
        monthYear: selectedMonth,
        accounts: snapshot.accounts,
        categories: snapshot.categories,
        transactions: snapshot.transactions,
        loans: snapshot.loans,
        currencySymbol: activeCurrencySymbol,
        startMillis: reportRange.start,
        endMillis: reportRange.end,
        periodLabel: reportRange.label,
      });
      const prefix = CsvExportScopeMeta[scope].filePrefix;
      const dateStamp = FormatUtils.formatIsoDate(Date.now());
      const fileName = `${prefix}_${dateStamp}.csv`;
      if (mode === 'share') {
        void CsvExporter.shareCsvFile(fileName, content, CsvExportScopeMeta[scope].title).then(
          (res) => {
            notifyUser(
              res === 'shared' ? 'CSV listo para compartir' : `Archivo descargado: ${fileName}`,
            );
          },
          () => {
            CsvExporter.downloadFile(fileName, content);
            notifyUser(`Archivo descargado: ${fileName}`);
          },
        );
      } else {
        CsvExporter.downloadFile(fileName, content);
        notifyUser(`CSV exportado: ${fileName}`);
      }
    },
    [selectedMonth, snapshot, activeCurrencySymbol, reportRange, notifyUser],
  );

  const exportJsonBackup = useCallback(() => {
    const nextRev = prefs.lastBackupRevision + 1;
    const payload = LocalRepositoryOps.buildBackupPayload(
      snapshot,
      nextRev,
      activeCurrencySymbol,
      activeThemeMode,
    );
    const json = JSON.stringify(payload, null, 2);
    const dateStamp = FormatUtils.formatIsoDate(Date.now());
    const fileName = `nivia_respaldo_${dateStamp}.json`;
    CsvExporter.downloadFile(fileName, json, 'application/json;charset=utf-8;');
    commitPrefs((p) => ({
      ...p,
      lastBackupRevision: nextRev,
      lastBackupAt: Date.now(),
    }));
    notifyUser(`Respaldo JSON exportado (Rev. ${nextRev})`);
  }, [snapshot, prefs.lastBackupRevision, activeCurrencySymbol, activeThemeMode, commitPrefs, notifyUser]);

  const importJsonBackup = useCallback(
    (rawJson: string) => {
      try {
        const parsed = JSON.parse(rawJson) as SaldoBackupPayload;
        if (!parsed || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
          notifyUser('El archivo no tiene un formato de respaldo Nivia válido.');
          return;
        }
        const nextTheme = Object.values(ThemeMode).includes(parsed.themeMode as ThemeMode)
          ? (parsed.themeMode as ThemeMode)
          : activeThemeMode;
        const nextCurrency = parsed.currencySymbol || activeCurrencySymbol;

        if (firebaseUser) {
          runCloudOp(
            FirestoreSaldoRepository.restoreBackupToFirestore(
              firebaseUser.uid,
              snapshot,
              parsed,
            ).then(() =>
              FirestoreSaldoRepository.saveSettings(
                firebaseUser.uid,
                {
                  id: 'preferences',
                  userId: firebaseUser.uid,
                  currencySymbol: nextCurrency,
                  themeMode: nextTheme,
                  pcWebAppUrl: prefs.pcWebAppUrl,
                },
                cloudSettingsExists,
              ),
            ),
            'Respaldo restaurado en Firebase',
          );
        } else {
          commitLocalSnapshot((prev) => LocalRepositoryOps.restoreFromBackup(prev, parsed));
          notifyUser('Respaldo restaurado correctamente');
        }

        commitPrefs((p) => ({
          ...p,
          currencySymbol: nextCurrency,
          themeMode: nextTheme,
          lastBackupRevision: Number(parsed.revision) || p.lastBackupRevision,
          lastBackupAt: Date.now(),
        }));
      } catch {
        notifyUser('No se pudo leer el archivo JSON de respaldo.');
      }
    },
    [
      firebaseUser,
      snapshot,
      activeThemeMode,
      activeCurrencySymbol,
      prefs.pcWebAppUrl,
      cloudSettingsExists,
      runCloudOp,
      commitLocalSnapshot,
      commitPrefs,
      notifyUser,
    ],
  );

  const setReminderEnabled = useCallback(
    (enabled: boolean) => {
      if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
      commitPrefs((p) => ({
        ...p,
        reminder: { ...p.reminder, enabled },
      }));
      notifyUser(enabled ? 'Recordatorio diario activado' : 'Recordatorio diario desactivado');
    },
    [commitPrefs, notifyUser],
  );

  const setReminderTime = useCallback(
    (hour: number, minute: number) => {
      commitPrefs((p) => ({
        ...p,
        reminder: {
          ...p.reminder,
          hour: Math.max(0, Math.min(23, hour)),
          minute: Math.max(0, Math.min(59, minute)),
        },
      }));
      notifyUser(
        `Hora actualizada a ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      );
    },
    [commitPrefs, notifyUser],
  );

  const setReminderSkipIfLoggedToday = useCallback(
    (skip: boolean) => {
      commitPrefs((p) => ({
        ...p,
        reminder: { ...p.reminder, skipIfLoggedToday: skip },
      }));
    },
    [commitPrefs],
  );

  const sendTestReminder = useCallback(() => {
    const title = 'Nivia · Recordatorio de movimientos';
    const body = 'No olvides registrar tus gastos, ingresos o abonos de hoy.';
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/nivia-icon.png' });
        notifyUser('Alerta de prueba enviada');
        return;
      }
      if (Notification.permission === 'default') {
        void Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            new Notification(title, { body, icon: '/nivia-icon.png' });
            notifyUser('Alerta de prueba enviada');
          } else {
            notifyUser(body);
          }
        });
        return;
      }
    }
    notifyUser(body);
  }, [notifyUser]);

  const value: SaldoContextValue = {
    uiState,
    toastMessage,
    dismissToast,
    notifyUser,
    signInWithGoogle,
    signOutGoogle,
    continueOfflineMode,
    returnToWelcomeScreen,
    previousMonth,
    nextMonth,
    setReportPreset,
    setCustomReportDateRange,
    setThemeMode,
    toggleQuickDarkMode,
    setCurrencySymbol,
    setSearchQuery,
    setTransactionFilter,
    toggleCategoryFilter,
    toggleAccountFilter,
    clearTransactionFilters,
    setLoanFilter,
    saveAccount,
    deleteAccount,
    saveCategory,
    updateCategoryBudget,
    deleteCategory,
    saveTransaction,
    deleteTransaction,
    saveLoan,
    saveLoanPayment,
    deleteLoanPayment,
    toggleLoanSettled,
    deleteLoan,
    exportCsv,
    exportJsonBackup,
    importJsonBackup,
    setReminderEnabled,
    setReminderTime,
    setReminderSkipIfLoggedToday,
    sendTestReminder,
  };

  return <SaldoContext.Provider value={value}>{children}</SaldoContext.Provider>;
};

export function useSaldo(): SaldoContextValue {
  const ctx = useContext(SaldoContext);
  if (!ctx) {
    throw new Error('useSaldo debe usarse dentro de SaldoProvider');
  }
  return ctx;
}
