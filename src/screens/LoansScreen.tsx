import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Landmark,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  LoanDirection,
  LoanFilter,
  LoanFilterLabels,
  LoanItemUi,
  LoanPaymentEntity,
} from '../types/saldo';
import { useSaldo } from '../context/SaldoContext';
import { FormatUtils } from '../utils/format';
import { EmptyStateCard, SaldoTopBar } from '../components/CommonComponents';

export const LoansScreen: React.FC<{
  onAddLoanClick: () => void;
  onEditLoanClick: (item: LoanItemUi) => void;
  onRecordPaymentClick: (item: LoanItemUi) => void;
  onEditPaymentClick: (item: LoanItemUi, payment: LoanPaymentEntity) => void;
}> = ({
  onAddLoanClick,
  onEditLoanClick,
  onRecordPaymentClick,
  onEditPaymentClick,
}) => {
  const { uiState, toggleQuickDarkMode, setLoanFilter, toggleLoanSettled } = useSaldo();
  const [expandedPayments, setExpandedPayments] = useState<Record<string, boolean>>({});

  const accountNamesById = useMemo(
    () => new Map(uiState.accounts.map((a) => [a.account.id, a.account.name])),
    [uiState.accounts],
  );

  return (
    <div className="mx-auto w-full max-w-[720px] pb-28">
      <SaldoTopBar
        title="Préstamos"
        isDarkTheme={uiState.isDarkTheme}
        onToggleDarkMode={toggleQuickDarkMode}
        trailingAction={
          <button
            type="button"
            onClick={onAddLoanClick}
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--primary-container)] px-3 py-2 text-xs font-semibold text-[var(--on-primary-container)] transition hover:opacity-90 cursor-pointer"
          >
            <Plus size={16} />
            <span>Préstamo</span>
          </button>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 px-5 py-2">
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--loan-granted)]" />
            <span className="text-xs font-semibold text-[var(--on-surface)]">
              Por cobrar
            </span>
          </div>
          <div className="mt-1 truncate font-mono-num text-base font-bold text-[var(--loan-granted)]">
            {FormatUtils.formatMoney(uiState.totalToCollect, uiState.currencySymbol)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--on-surface-variant)]">
            Otorgados
          </div>
        </div>

        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--loan-received)]" />
            <span className="text-xs font-semibold text-[var(--on-surface)]">
              Por pagar
            </span>
          </div>
          <div className="mt-1 truncate font-mono-num text-base font-bold text-[var(--loan-received)]">
            {FormatUtils.formatMoney(uiState.totalToPay, uiState.currencySymbol)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--on-surface-variant)]">
            Recibidos
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto px-5 py-1.5 no-scrollbar">
        {Object.values(LoanFilter).map((filter) => {
          const active = uiState.loanFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setLoanFilter(filter)}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)]'
              }`}
            >
              {LoanFilterLabels[filter]}
            </button>
          );
        })}
      </div>

      {/* Loans List */}
      <div className="mt-2 space-y-3 px-5">
        {uiState.loans.length === 0 ? (
          <EmptyStateCard
            icon={<Landmark size={26} />}
            title="Sin préstamos en esta vista"
            subtitle="Registra dinero que prestaste o te prestaron y lleva control de cada abono."
            className="mt-1"
          />
        ) : (
          uiState.loans.map((item) => {
            const loan = item.loan;
            const isGranted = loan.direction === LoanDirection.GRANTED;
            const accent = isGranted ? 'var(--loan-granted)' : 'var(--loan-received)';
            const accentBg = isGranted
              ? 'rgba(2, 132, 199, 0.14)'
              : 'rgba(124, 58, 237, 0.14)';
            const directionTag = isGranted ? 'Otorgado · Te deben' : 'Recibido · Debes';
            const showAll = Boolean(expandedPayments[loan.id]);
            const visiblePayments = showAll ? item.payments : item.payments.slice(0, 3);

            const metaParts = [FormatUtils.formatDate(loan.loanDate)];
            if (item.accountName) metaParts.push(`Cuenta: ${item.accountName}`);
            if (isGranted && item.expenseCategoryName) {
              metaParts.push(`Gasto: ${item.expenseCategoryName}`);
            } else if (!isGranted && item.incomeCategoryName) {
              metaParts.push(`Ingreso: ${item.incomeCategoryName}`);
            }

            return (
              <div
                key={loan.id}
                onClick={() => onEditLoanClick(item)}
                className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4 space-y-3 transition hover:bg-[var(--surface-variant)]/30 cursor-pointer"
              >
                <div className="flex items-center">
                  <div
                    className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-base font-bold"
                    style={{ backgroundColor: accentBg, color: accent }}
                  >
                    {loan.personName.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="ml-3 min-w-0 flex-1">
                    <div className="truncate text-base font-semibold text-[var(--on-surface)]">
                      {loan.personName}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[11px] font-medium"
                        style={{ backgroundColor: accentBg, color: accent }}
                      >
                        {directionTag}
                      </span>
                      {loan.dueDate != null && (
                        <span className="text-[11px] text-[var(--on-surface-variant)]">
                          {`Vence ${FormatUtils.formatShortDate(loan.dueDate)}`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="ml-2 text-right">
                    <div
                      className="font-mono-num text-sm font-bold"
                      style={{ color: loan.settled ? 'var(--income)' : accent }}
                    >
                      {loan.settled
                        ? 'Saldado'
                        : FormatUtils.formatMoney(item.remainingAmount, uiState.currencySymbol)}
                    </div>
                    <div className="text-[11px] text-[var(--on-surface-variant)]">
                      {`de ${FormatUtils.formatMoney(loan.principalAmount, uiState.currencySymbol)}`}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditLoanClick(item);
                    }}
                    aria-label="Editar préstamo"
                    className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
                  >
                    <Pencil size={16} />
                  </button>
                </div>

                <div className="text-[11px] text-[var(--on-surface-variant)]">
                  {metaParts.join(' · ')}
                </div>

                <div className="h-[7px] w-full overflow-hidden rounded-full bg-[var(--surface-variant)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${(loan.settled ? 1 : item.progressRatio) * 100}%`,
                      backgroundColor: loan.settled ? 'var(--income)' : accent,
                    }}
                  />
                </div>

                {loan.notes && (
                  <p className="text-xs text-[var(--on-surface-variant)]">{loan.notes}</p>
                )}

                {item.payments.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-xl bg-[var(--surface-variant)]/50 px-3 py-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--on-surface)]">
                        {`Abonos (${item.payments.length})`}
                      </span>
                      {item.payments.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPayments((prev) => ({
                              ...prev,
                              [loan.id]: !showAll,
                            }))
                          }
                          className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                        >
                          {showAll ? 'Ver menos' : 'Ver todos'}
                        </button>
                      )}
                    </div>

                    {visiblePayments.map((payment) => {
                      const accLabel = payment.accountId
                        ? accountNamesById.get(payment.accountId)
                        : undefined;
                      const paySub = [
                        FormatUtils.formatDate(payment.timestamp),
                        accLabel,
                        payment.note || undefined,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      return (
                        <button
                          key={payment.id}
                          type="button"
                          onClick={() => onEditPaymentClick(item, payment)}
                          className="flex w-full items-center justify-between rounded-lg px-1.5 py-1 text-left transition hover:bg-[var(--surface)]/60 cursor-pointer"
                        >
                          <span className="min-w-0 flex-1 truncate text-xs text-[var(--on-surface-variant)]">
                            {paySub}
                          </span>
                          <span className="mx-2 font-mono-num text-xs font-medium text-[var(--on-surface)]">
                            {FormatUtils.formatMoney(payment.amount, uiState.currencySymbol)}
                          </span>
                          <Pencil size={13} className="shrink-0 text-[var(--on-surface-variant)]" />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 pt-0.5"
                >
                  {!loan.settled && (
                    <button
                      type="button"
                      onClick={() => onRecordPaymentClick(item)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--primary-container)] py-2 text-xs font-semibold text-[var(--on-primary-container)] transition hover:opacity-90 cursor-pointer"
                    >
                      <Banknote size={15} />
                      <span>Abonar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleLoanSettled(loan)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-2 text-xs font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
                  >
                    {loan.settled ? (
                      <RotateCcw size={15} />
                    ) : (
                      <CheckCircle2 size={15} />
                    )}
                    <span>{loan.settled ? 'Reabrir' : 'Saldar'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
