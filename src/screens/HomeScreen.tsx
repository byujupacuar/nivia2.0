import React from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import {
  AccountEntity,
  AccountTypeMeta,
  TransactionEntity,
  TransactionFilter,
  TransactionFilterLabels,
  TransactionType,
} from '../types/saldo';
import { useSaldo } from '../context/SaldoContext';
import { FormatUtils, argbToCssHex, argbToRgba } from '../utils/format';
import {
  CategoryIconBadge,
  EmptyStateCard,
  MonthSwitcherPill,
  SaldoTopBar,
  SectionHeaderRow,
} from '../components/CommonComponents';

export const HomeScreen: React.FC<{
  onAddAccountClick: () => void;
  onEditAccountClick: (acc: AccountEntity) => void;
  onAddTransactionClick: () => void;
  onTransferClick: () => void;
  onEditTransactionClick: (tx: TransactionEntity) => void;
  onOpenSettings: () => void;
}> = ({
  onAddAccountClick,
  onEditAccountClick,
  onAddTransactionClick,
  onTransferClick,
  onEditTransactionClick,
  onOpenSettings,
}) => {
  const {
    uiState,
    toggleQuickDarkMode,
    previousMonth,
    nextMonth,
    setSearchQuery,
    setTransactionFilter,
    toggleCategoryFilter,
    toggleAccountFilter,
    clearTransactionFilters,
  } = useSaldo();

  return (
    <div className="mx-auto w-full max-w-[720px] pb-28">
      <SaldoTopBar
        title="Nivia"
        isDarkTheme={uiState.isDarkTheme}
        onToggleDarkMode={toggleQuickDarkMode}
        showLogo
        trailingAction={
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Ir a Ajustes"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[var(--surface-variant)] text-xs font-bold text-[var(--on-surface-variant)] transition hover:opacity-90 cursor-pointer"
          >
            L
          </button>
        }
      />

      <div className="flex justify-center px-5 py-1">
        <MonthSwitcherPill
          monthYear={uiState.selectedMonth}
          onPreviousMonth={previousMonth}
          onNextMonth={nextMonth}
        />
      </div>

      {/* Hero Balance Card */}
      <div className="px-5 py-3">
        <div
          className="rounded-2xl border border-[var(--outline)] p-5"
          style={{
            background: uiState.isDarkTheme
              ? 'linear-gradient(135deg, var(--surface) 0%, rgba(6, 78, 59, 0.35) 100%)'
              : 'linear-gradient(135deg, var(--surface) 0%, rgba(209, 250, 229, 0.45) 100%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--on-surface-variant)]">
              Balance del mes
            </span>
            <span className="text-xs font-medium text-[var(--primary)]">
              {`Total cuentas: ${FormatUtils.formatMoney(uiState.totalAccountsBalance, uiState.currencySymbol)}`}
            </span>
          </div>

          <div
            className={`mt-1.5 font-mono-num text-[30px] leading-9 font-bold tracking-tight ${
              uiState.monthNetBalance >= 0
                ? 'text-[var(--on-surface)]'
                : 'text-[var(--expense)]'
            }`}
          >
            {FormatUtils.formatMoney(
              uiState.monthNetBalance,
              uiState.currencySymbol,
              uiState.monthNetBalance > 0,
            )}
          </div>

          <div className="mt-4.5 grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)]/85 px-3 py-2.5">
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: 'rgba(5, 150, 105, 0.14)', color: 'var(--income)' }}
              >
                <ArrowUp size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                  Ingresos
                </div>
                <div className="truncate font-mono-num text-[13px] font-semibold text-[var(--on-surface)]">
                  {FormatUtils.formatMoney(uiState.monthIncome, uiState.currencySymbol)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)]/85 px-3 py-2.5">
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: 'rgba(225, 29, 72, 0.14)', color: 'var(--expense)' }}
              >
                <ArrowDown size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                  Gastos
                </div>
                <div className="truncate font-mono-num text-[13px] font-semibold text-[var(--on-surface)]">
                  {FormatUtils.formatMoney(uiState.monthExpense, uiState.currencySymbol)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-2 px-5 py-1">
        <button
          type="button"
          onClick={onAddTransactionClick}
          className="flex flex-col items-center gap-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-2 py-3 transition hover:bg-[var(--surface-variant)]/50 cursor-pointer"
        >
          <div
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(5, 150, 105, 0.14)', color: 'var(--primary)' }}
          >
            <Plus size={18} />
          </div>
          <span className="text-xs font-medium text-[var(--on-surface)]">Registrar</span>
        </button>

        <button
          type="button"
          onClick={onTransferClick}
          className="flex flex-col items-center gap-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-2 py-3 transition hover:bg-[var(--surface-variant)]/50 cursor-pointer"
        >
          <div
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(2, 132, 199, 0.14)', color: 'var(--loan-granted)' }}
          >
            <ArrowLeftRight size={18} />
          </div>
          <span className="text-xs font-medium text-[var(--on-surface)]">Transferir</span>
        </button>
      </div>

      {/* Accounts Carousel */}
      <div className="mt-3.5 space-y-2">
        <SectionHeaderRow
          title={`Cuentas (${uiState.accounts.length})`}
          actionLabel="+ Nueva cuenta"
          onActionClick={onAddAccountClick}
          className="px-5"
        />

        <div className="flex gap-2.5 overflow-x-auto px-5 pb-1 no-scrollbar">
          {uiState.accounts.map((accItem) => {
            const acc = accItem.account;
            const isSelected = uiState.selectedAccountFilterId === acc.id;
            const accentCss = argbToCssHex(acc.colorHex);
            return (
              <div
                key={acc.id}
                onClick={() => toggleAccountFilter(acc.id)}
                className="w-[176px] shrink-0 rounded-xl p-3 transition cursor-pointer"
                style={{
                  backgroundColor: isSelected
                    ? argbToRgba(acc.colorHex, 0.12)
                    : 'var(--surface)',
                  border: isSelected
                    ? `1.5px solid ${accentCss}`
                    : '1px solid var(--outline)',
                }}
              >
                <div className="flex items-center justify-between">
                  <CategoryIconBadge
                    iconKey={acc.iconKey}
                    colorHex={acc.colorHex}
                    size={34}
                    iconSize={18}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditAccountClick(acc);
                    }}
                    aria-label={`Editar cuenta ${acc.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
                  >
                    <Pencil size={15} />
                  </button>
                </div>

                <div className="mt-2">
                  <div className="truncate text-sm font-semibold text-[var(--on-surface)]">
                    {acc.name}
                  </div>
                  <div className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                    {AccountTypeMeta[acc.accountType].label}
                  </div>
                </div>

                <div
                  className={`mt-2 truncate font-mono-num text-base font-bold ${
                    accItem.currentBalance >= 0
                      ? 'text-[var(--on-surface)]'
                      : 'text-[var(--expense)]'
                  }`}
                >
                  {FormatUtils.formatMoney(accItem.currentBalance, uiState.currencySymbol)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transactions Header + Search + Filters */}
      <div className="mt-4 space-y-2.5">
        <SectionHeaderRow
          title={`Movimientos (${uiState.monthTransactions.length})`}
          actionLabel={uiState.hasActiveTransactionFilters ? 'Limpiar filtros' : null}
          onActionClick={clearTransactionFilters}
          className="px-5"
        />

        <div className="px-5">
          <div className="relative flex items-center">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 text-[var(--on-surface-variant)]"
            />
            <input
              type="text"
              value={uiState.searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por descripción, categoría o cuenta..."
              className="w-full rounded-2xl border border-[var(--outline)] bg-[var(--surface)] py-2.5 pl-10 pr-10 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
            {uiState.searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 flex h-7 w-7 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto px-5 pb-1 no-scrollbar">
          {Object.values(TransactionFilter).map((filter) => {
            const active = uiState.transactionFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setTransactionFilter(filter)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)]'
                }`}
              >
                {TransactionFilterLabels[filter]}
              </button>
            );
          })}

          {uiState.categories.map((cat) => {
            const selected = uiState.selectedCategoryFilterId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategoryFilter(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  selected
                    ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: argbToCssHex(cat.colorHex) }}
                />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transaction List */}
      <div className="mt-2 space-y-2.5 px-5">
        {uiState.monthTransactions.length === 0 ? (
          uiState.hasActiveTransactionFilters ? (
            <EmptyStateCard
              icon={<SearchX size={26} />}
              title="Sin resultados que coincidan"
              subtitle={`No hay movimientos en ${FormatUtils.formatDate(
                new Date(uiState.selectedMonth.year, uiState.selectedMonth.month - 1, 1).getTime(),
              ).slice(3)} para esa descripción, categoría o cuenta.`}
              actionLabel="Limpiar filtros"
              onActionClick={clearTransactionFilters}
              className="mt-1"
            />
          ) : (
            <EmptyStateCard
              icon={<ReceiptText size={26} />}
              title="Sin movimientos en este mes"
              subtitle="Toca + para registrar un gasto o ingreso y asignarlo a una de tus cuentas."
              className="mt-1"
            />
          )
        ) : (
          uiState.monthTransactions.map((item) => {
            const tx = item.transaction;
            const cat = item.category;
            const acc = item.account;
            const destAcc = item.destinationAccount;
            const isExpense = tx.type === TransactionType.EXPENSE;
            const isTransfer = tx.type === TransactionType.TRANSFER;

            let amountText: string;
            let amountColor: string;
            if (isTransfer) {
              if (uiState.selectedAccountFilterId === tx.destinationAccountId) {
                amountText = `+${FormatUtils.formatMoney(tx.amount, uiState.currencySymbol)}`;
                amountColor = 'var(--income)';
              } else if (uiState.selectedAccountFilterId === tx.accountId) {
                amountText = `-${FormatUtils.formatMoney(tx.amount, uiState.currencySymbol)}`;
                amountColor = 'var(--expense)';
              } else {
                amountText = FormatUtils.formatMoney(tx.amount, uiState.currencySymbol);
                amountColor = 'var(--loan-granted)';
              }
            } else if (isExpense) {
              amountText = `-${FormatUtils.formatMoney(tx.amount, uiState.currencySymbol)}`;
              amountColor = 'var(--expense)';
            } else {
              amountText = `+${FormatUtils.formatMoney(tx.amount, uiState.currencySymbol)}`;
              amountColor = 'var(--income)';
            }

            const subtitle = isTransfer
              ? `${acc?.name ?? 'Origen'} → ${destAcc?.name ?? 'Destino'} · ${FormatUtils.formatShortDate(tx.timestamp)}`
              : `${cat?.name ?? 'Sin categoría'}${acc ? ` · ${acc.name}` : ''} · ${FormatUtils.formatShortDate(tx.timestamp)}`;

            return (
              <div
                key={tx.id}
                onClick={() => onEditTransactionClick(tx)}
                className="flex items-center rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-3 transition hover:bg-[var(--surface-variant)]/40 cursor-pointer"
              >
                {isTransfer ? (
                  <div
                    className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[14px]"
                    style={{
                      backgroundColor: 'rgba(2, 132, 199, 0.14)',
                      color: 'var(--loan-granted)',
                    }}
                  >
                    <ArrowLeftRight size={20} />
                  </div>
                ) : (
                  <CategoryIconBadge
                    iconKey={cat?.iconKey ?? 'category'}
                    colorHex={cat?.colorHex ?? 0xff64748b}
                  />
                )}

                <div className="ml-3 min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-[var(--on-surface)]">
                    {tx.title}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-[var(--on-surface-variant)]">
                    {subtitle}
                  </div>
                </div>

                <div className="ml-2.5 shrink-0 text-right">
                  <div className="font-mono-num text-sm font-semibold" style={{ color: amountColor }}>
                    {amountText}
                  </div>
                  <div className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                    Editar
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
