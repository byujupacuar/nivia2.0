import React, { useState } from 'react';
import {
  BarChart3,
  CloudOff,
  Home,
  Landmark,
  Loader2,
  PieChart,
  Plus,
  Settings,
} from 'lucide-react';
import {
  AccountEntity,
  CategoryEntity,
  LoanItemUi,
  LoanPaymentEntity,
  TransactionEntity,
  TransactionType,
} from './types/saldo';
import { SaldoProvider, useSaldo } from './context/SaldoContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { HomeScreen } from './screens/HomeScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { ReportsScreen } from './screens/ReportsScreen';
import { LoansScreen } from './screens/LoansScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import {
  AccountEditorModal,
  BudgetLimitModal,
  CategoryEditorModal,
  TransactionEditorModal,
} from './components/modals/TransactionAndCategoryModals';
import {
  CsvExportModal,
  LoanEditorModal,
  LoanPaymentModal,
} from './components/modals/LoanAndExportModals';

type RouteKey = 'home' | 'budgets' | 'reports' | 'loans' | 'settings';

const DESTINATIONS: Array<{
  route: RouteKey;
  label: string;
  icon: React.FC<{ size?: number }>;
}> = [
  { route: 'home', label: 'Inicio', icon: Home },
  { route: 'budgets', label: 'Presup.', icon: PieChart },
  { route: 'reports', label: 'Reportes', icon: BarChart3 },
  { route: 'loans', label: 'Préstamos', icon: Landmark },
  { route: 'settings', label: 'Ajustes', icon: Settings },
];

const SaldoShell: React.FC = () => {
  const {
    uiState,
    toastMessage,
    dismissToast,
    signInWithGoogle,
    continueOfflineMode,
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
    deleteLoan,
    exportCsv,
  } = useSaldo();

  const [currentRoute, setCurrentRoute] = useState<RouteKey>('home');

  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<TransactionEntity | null>(null);
  const [defaultTxType, setDefaultTxType] = useState<TransactionType>(
    TransactionType.EXPENSE,
  );

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountEntity | null>(null);

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryEntity | null>(null);
  const [defaultCatType, setDefaultCatType] = useState<
    TransactionType.EXPENSE | TransactionType.INCOME
  >(TransactionType.EXPENSE);

  const [editingBudgetCategory, setEditingBudgetCategory] =
    useState<CategoryEntity | null>(null);

  const [showLoanModal, setShowLoanModal] = useState(false);
  const [editingLoanItem, setEditingLoanItem] = useState<LoanItemUi | null>(null);

  const [payingLoanItem, setPayingLoanItem] = useState<LoanItemUi | null>(null);
  const [editingPaymentPair, setEditingPaymentPair] = useState<{
    item: LoanItemUi;
    payment: LoanPaymentEntity;
  } | null>(null);

  const [showCsvModal, setShowCsvModal] = useState(false);

  if (!uiState.authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-[var(--on-surface-variant)]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-[var(--primary)]" />
          <span className="text-xs font-medium">Cargando Nivia...</span>
        </div>
      </div>
    );
  }

  if (!uiState.guestModeSkipped) {
    return (
      <WelcomeScreen
        isAuthBusy={uiState.isAuthBusy}
        onSignInWithGoogle={() => void signInWithGoogle()}
        onContinueOffline={continueOfflineMode}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--on-surface)]">
      {/* Desktop Navigation Rail */}
      <aside className="hidden md:flex w-20 lg:w-24 shrink-0 flex-col items-center border-r border-[var(--outline)] bg-[var(--surface)] py-5 gap-3 sticky top-0 h-screen">
        {DESTINATIONS.map((dest) => {
          const Icon = dest.icon;
          const active = currentRoute === dest.route;
          return (
            <button
              key={dest.route}
              type="button"
              onClick={() => setCurrentRoute(dest.route)}
              className="flex w-16 flex-col items-center gap-1 rounded-2xl py-2 transition cursor-pointer"
            >
              <div
                className={`flex h-9 w-14 items-center justify-center rounded-full transition ${
                  active
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)]'
                }`}
              >
                <Icon size={20} />
              </div>
              <span
                className={`text-[11px] font-medium ${
                  active ? 'font-semibold text-[var(--on-surface)]' : 'text-[var(--on-surface-variant)]'
                }`}
              >
                {dest.label}
              </span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {!uiState.isOnline && (
          <div className="flex items-center justify-center gap-2 bg-[var(--secondary-container)] px-4 py-2 text-xs font-medium text-[var(--on-secondary-container)]">
            <CloudOff size={15} />
            <span>Sin conexión · Guardando movimientos localmente en tu dispositivo</span>
          </div>
        )}

        <main className="flex-1">
          {currentRoute === 'home' && (
            <HomeScreen
              onAddAccountClick={() => {
                setEditingAccount(null);
                setShowAccountModal(true);
              }}
              onEditAccountClick={(acc) => {
                setEditingAccount(acc);
                setShowAccountModal(true);
              }}
              onAddTransactionClick={() => {
                setEditingTransaction(null);
                setDefaultTxType(TransactionType.EXPENSE);
                setShowTransactionModal(true);
              }}
              onTransferClick={() => {
                setEditingTransaction(null);
                setDefaultTxType(TransactionType.TRANSFER);
                setShowTransactionModal(true);
              }}
              onEditTransactionClick={(tx) => {
                setEditingTransaction(tx);
                setDefaultTxType(tx.type);
                setShowTransactionModal(true);
              }}
              onOpenSettings={() => setCurrentRoute('settings')}
            />
          )}

          {currentRoute === 'budgets' && (
            <BudgetsScreen
              onEditBudgetClick={(cat) => setEditingBudgetCategory(cat)}
              onNewCategoryClick={() => {
                setEditingCategory(null);
                setDefaultCatType(TransactionType.EXPENSE);
                setShowCategoryModal(true);
              }}
              onEditCategoryClick={(cat) => {
                setEditingCategory(cat);
                setDefaultCatType(cat.type);
                setShowCategoryModal(true);
              }}
            />
          )}

          {currentRoute === 'reports' && <ReportsScreen />}

          {currentRoute === 'loans' && (
            <LoansScreen
              onAddLoanClick={() => {
                setEditingLoanItem(null);
                setShowLoanModal(true);
              }}
              onEditLoanClick={(item) => {
                setEditingLoanItem(item);
                setShowLoanModal(true);
              }}
              onRecordPaymentClick={(item) => {
                setEditingPaymentPair(null);
                setPayingLoanItem(item);
              }}
              onEditPaymentClick={(item, payment) => {
                setPayingLoanItem(null);
                setEditingPaymentPair({ item, payment });
              }}
            />
          )}

          {currentRoute === 'settings' && (
            <SettingsScreen
              onAddAccountClick={() => {
                setEditingAccount(null);
                setShowAccountModal(true);
              }}
              onEditAccountClick={(acc) => {
                setEditingAccount(acc);
                setShowAccountModal(true);
              }}
              onOpenCsvModal={() => setShowCsvModal(true)}
            />
          )}
        </main>
      </div>

      {/* FAB for Home & Loans */}
      {(currentRoute === 'home' || currentRoute === 'loans') && (
        <button
          type="button"
          onClick={() => {
            if (currentRoute === 'loans') {
              setEditingLoanItem(null);
              setShowLoanModal(true);
            } else {
              setEditingTransaction(null);
              setDefaultTxType(TransactionType.EXPENSE);
              setShowTransactionModal(true);
            }
          }}
          aria-label={currentRoute === 'loans' ? 'Nuevo préstamo' : 'Nuevo movimiento'}
          className="fixed right-5 bottom-20 md:bottom-7 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)] text-[var(--on-primary)] shadow-lg transition hover:opacity-95 active:scale-95 cursor-pointer"
        >
          <Plus size={24} />
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex md:hidden items-center justify-around border-t border-[var(--outline)] bg-[var(--surface)] px-1 py-1.5">
        {DESTINATIONS.map((dest) => {
          const Icon = dest.icon;
          const active = currentRoute === dest.route;
          return (
            <button
              key={dest.route}
              type="button"
              onClick={() => setCurrentRoute(dest.route)}
              className="flex flex-1 flex-col items-center gap-0.5 py-1 cursor-pointer"
            >
              <div
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'text-[var(--on-surface-variant)]'
                }`}
              >
                <Icon size={18} />
              </div>
              <span
                className={`text-[11px] ${
                  active
                    ? 'font-semibold text-[var(--on-surface)]'
                    : 'text-[var(--on-surface-variant)]'
                }`}
              >
                {dest.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Snackbar Toast */}
      {toastMessage && (
        <div
          onClick={dismissToast}
          className="fixed bottom-20 md:bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[var(--on-surface)] px-4 py-2.5 text-xs font-medium text-[var(--surface)] shadow-lg cursor-pointer"
        >
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      <TransactionEditorModal
        open={showTransactionModal}
        initialTransaction={editingTransaction}
        defaultType={defaultTxType}
        accounts={uiState.rawAccounts}
        categories={uiState.categories}
        currencySymbol={uiState.currencySymbol}
        onDismiss={() => setShowTransactionModal(false)}
        onSave={saveTransaction}
        onDelete={deleteTransaction}
        onRequestNewCategory={(t) => {
          setEditingCategory(null);
          setDefaultCatType(t);
          setShowCategoryModal(true);
        }}
        onRequestNewAccount={() => {
          setEditingAccount(null);
          setShowAccountModal(true);
        }}
      />

      <AccountEditorModal
        open={showAccountModal}
        initialAccount={editingAccount}
        currencySymbol={uiState.currencySymbol}
        onDismiss={() => setShowAccountModal(false)}
        onSave={saveAccount}
        onDelete={deleteAccount}
      />

      <CategoryEditorModal
        open={showCategoryModal}
        initialCategory={editingCategory}
        defaultType={defaultCatType}
        currencySymbol={uiState.currencySymbol}
        onDismiss={() => setShowCategoryModal(false)}
        onSave={saveCategory}
        onDelete={deleteCategory}
      />

      <BudgetLimitModal
        category={editingBudgetCategory}
        currencySymbol={uiState.currencySymbol}
        onDismiss={() => setEditingBudgetCategory(null)}
        onEditCategory={(cat) => {
          setEditingCategory(cat);
          setDefaultCatType(cat.type);
          setShowCategoryModal(true);
        }}
        onSave={updateCategoryBudget}
      />

      <LoanEditorModal
        open={showLoanModal}
        initialLoan={editingLoanItem?.loan ?? null}
        initialPaymentsCount={editingLoanItem?.payments.length ?? 0}
        accounts={uiState.rawAccounts}
        categories={uiState.categories}
        currencySymbol={uiState.currencySymbol}
        onDismiss={() => setShowLoanModal(false)}
        onSave={saveLoan}
        onDelete={deleteLoan}
      />

      <LoanPaymentModal
        open={Boolean(payingLoanItem || editingPaymentPair)}
        loan={payingLoanItem?.loan ?? editingPaymentPair?.item.loan ?? null}
        initialPayment={editingPaymentPair?.payment ?? null}
        remainingAmount={
          payingLoanItem?.remainingAmount ?? editingPaymentPair?.item.remainingAmount ?? 0
        }
        accounts={uiState.rawAccounts}
        categories={uiState.categories}
        currencySymbol={uiState.currencySymbol}
        onDismiss={() => {
          setPayingLoanItem(null);
          setEditingPaymentPair(null);
        }}
        onConfirmPayment={saveLoanPayment}
        onDeletePayment={deleteLoanPayment}
      />

      <CsvExportModal
        open={showCsvModal}
        onDismiss={() => setShowCsvModal(false)}
        onExport={exportCsv}
      />
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <SaldoProvider>
        <SaldoShell />
      </SaldoProvider>
    </ErrorBoundary>
  );
}

export default App;
