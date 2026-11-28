import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, Share2, Trash2, X } from 'lucide-react';
import {
  AccountEntity,
  CategoryEntity,
  LoanDirection,
  LoanEntity,
  LoanPaymentEntity,
  TransactionType,
} from '../../types/saldo';
import { CsvExportScope, CsvExportScopeMeta } from '../../utils/csvExporter';
import { FormatUtils, argbToCssHex } from '../../utils/format';
import { CategoryIcon } from '../IconMapper';

export const LoanEditorModal: React.FC<{
  open: boolean;
  initialLoan: LoanEntity | null;
  initialPaymentsCount: number;
  accounts: AccountEntity[];
  categories: CategoryEntity[];
  currencySymbol: string;
  onDismiss: () => void;
  onSave: (input: {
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
  onDelete: (id: string) => void;
}> = ({
  open,
  initialLoan,
  initialPaymentsCount,
  accounts,
  categories,
  currencySymbol,
  onDismiss,
  onSave,
  onDelete,
}) => {
  const [direction, setDirection] = useState<LoanDirection>(LoanDirection.RECEIVED);
  const [personName, setPersonName] = useState('');
  const [principalText, setPrincipalText] = useState('');
  const [paidText, setPaidText] = useState('');
  const [loanDate, setLoanDate] = useState(Date.now());
  const [dueDate, setDueDate] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedIncomeCategoryId, setSelectedIncomeCategoryId] = useState('');
  const [selectedExpenseCategoryId, setSelectedExpenseCategoryId] = useState('');
  const [recordAccountMovement, setRecordAccountMovement] = useState(true);

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === TransactionType.INCOME),
    [categories],
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === TransactionType.EXPENSE),
    [categories],
  );

  useEffect(() => {
    if (!open) return;
    setDirection(initialLoan?.direction ?? LoanDirection.RECEIVED);
    setPersonName(initialLoan?.personName ?? '');
    setPrincipalText(initialLoan ? String(initialLoan.principalAmount) : '');
    setPaidText(initialLoan && initialLoan.paidAmount > 0 ? String(initialLoan.paidAmount) : '');
    setLoanDate(initialLoan?.loanDate ?? Date.now());
    setDueDate(initialLoan?.dueDate ?? null);
    setNotes(initialLoan?.notes ?? '');
    setRecordAccountMovement(
      initialLoan == null ? true : Boolean(initialLoan.transactionId),
    );

    const defAcc =
      initialLoan?.accountId && accounts.some((a) => a.id === initialLoan.accountId)
        ? initialLoan.accountId
        : (accounts[0]?.id ?? '');
    setSelectedAccountId(defAcc);

    const defInc =
      initialLoan?.incomeCategoryId &&
      incomeCategories.some((c) => c.id === initialLoan.incomeCategoryId)
        ? initialLoan.incomeCategoryId
        : (incomeCategories.find((c) => c.name.toLowerCase() === 'préstamo recibido')?.id ??
          incomeCategories.find((c) => c.name.toLowerCase().includes('préstamo'))?.id ??
          incomeCategories[0]?.id ??
          '');
    setSelectedIncomeCategoryId(defInc);

    const defExp =
      initialLoan?.expenseCategoryId &&
      expenseCategories.some((c) => c.id === initialLoan.expenseCategoryId)
        ? initialLoan.expenseCategoryId
        : (expenseCategories.find((c) => c.name.toLowerCase() === 'préstamo otorgado')?.id ??
          expenseCategories.find((c) => c.name.toLowerCase().includes('préstamo'))?.id ??
          expenseCategories[0]?.id ??
          '');
    setSelectedExpenseCategoryId(defExp);
  }, [open, initialLoan, accounts, incomeCategories, expenseCategories]);

  if (!open) return null;

  const principal = Number(principalText) || 0;
  const paid = Number(paidText) || 0;
  const canSave = personName.trim().length > 0 && principal > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full sm:max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[var(--on-surface)]">
            {initialLoan ? 'Editar préstamo' : 'Nuevo préstamo'}
          </h2>
          <div className="flex items-center gap-1">
            {initialLoan && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialLoan.id);
                  onDismiss();
                }}
                aria-label="Eliminar préstamo"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--error)] hover:bg-[var(--error-container)] cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] p-1">
          {[
            { value: LoanDirection.RECEIVED, label: 'Recibido (Debo)' },
            { value: LoanDirection.GRANTED, label: 'Otorgado (Presté)' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDirection(opt.value)}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                direction === opt.value
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                  : 'text-[var(--on-surface-variant)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Persona o entidad
            </label>
            <input
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="Ej. Ana López, Banco"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              {`Monto total (${currencySymbol})`}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={principalText}
              onChange={(e) => {
                const filtered = e.target.value.replace(',', '.');
                if (filtered === '' || /^\d*\.?\d{0,2}$/.test(filtered)) {
                  setPrincipalText(filtered);
                }
              }}
              placeholder="0.00"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-base text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              {direction === LoanDirection.RECEIVED
                ? 'Cuenta donde entra el préstamo'
                : 'Cuenta asociada'}
            </span>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {accounts.map((acc) => {
                const selected = acc.id === selectedAccountId;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setSelectedAccountId(acc.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                        : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)]'
                    }`}
                  >
                    <CategoryIcon
                      iconKey={acc.iconKey}
                      size={15}
                      style={{ color: argbToCssHex(acc.colorHex) }}
                    />
                    <span>{acc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {direction === LoanDirection.RECEIVED ? (
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
                Categoría de ingreso (al recibir)
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {incomeCategories.map((cat) => {
                  const selected = cat.id === selectedIncomeCategoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedIncomeCategoryId(cat.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)]'
                      }`}
                    >
                      <CategoryIcon
                        iconKey={cat.iconKey}
                        size={15}
                        style={{ color: argbToCssHex(cat.colorHex) }}
                      />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
                La categoría de gasto se elige al registrar cada abono.
              </p>
            </div>
          ) : (
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
                Categoría de gasto (al otorgar)
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {expenseCategories.map((cat) => {
                  const selected = cat.id === selectedExpenseCategoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedExpenseCategoryId(cat.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                          : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)]'
                      }`}
                    >
                      <CategoryIcon
                        iconKey={cat.iconKey}
                        size={15}
                        style={{ color: argbToCssHex(cat.colorHex) }}
                      />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
                La categoría de ingreso se elige al cobrar cada abono.
              </p>
            </div>
          )}

          <label className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-variant)] px-3.5 py-2.5 cursor-pointer">
            <div>
              <span className="block text-sm font-semibold text-[var(--on-surface)]">
                {direction === LoanDirection.RECEIVED
                  ? 'Registrar entrada en cuenta'
                  : 'Registrar salida de cuenta'}
              </span>
              <span className="block text-xs text-[var(--on-surface-variant)]">
                {direction === LoanDirection.RECEIVED
                  ? 'Suma el monto recibido como ingreso en la cuenta seleccionada.'
                  : 'Descuenta el monto prestado como gasto de la cuenta seleccionada.'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={recordAccountMovement}
              onChange={(e) => setRecordAccountMovement(e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
            />
          </label>

          {initialPaymentsCount === 0 ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
                {`Ya abonado (${currencySymbol}, opcional)`}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={paidText}
                onChange={(e) => {
                  const filtered = e.target.value.replace(',', '.');
                  if (filtered === '' || /^\d*\.?\d{0,2}$/.test(filtered)) {
                    setPaidText(filtered);
                  }
                }}
                placeholder="0.00"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
              />
            </div>
          ) : (
            <p className="text-xs text-[var(--on-surface-variant)]">
              {`Abonado en ${initialPaymentsCount} abono(s): ${FormatUtils.formatMoney(initialLoan?.paidAmount ?? 0, currencySymbol)}. Puedes editar cada abono directamente en la tarjeta.`}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
                Fecha del préstamo
              </label>
              <div className="relative flex items-center">
                <Calendar
                  size={15}
                  className="pointer-events-none absolute left-3 text-[var(--on-surface-variant)]"
                />
                <input
                  type="date"
                  value={FormatUtils.formatIsoDate(loanDate)}
                  onChange={(e) =>
                    setLoanDate(FormatUtils.parseInputDateToLocalMillis(e.target.value, loanDate))
                  }
                  className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] py-2 pl-9 pr-3 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                  Fecha límite (opcional)
                </label>
                {dueDate != null && (
                  <button
                    type="button"
                    onClick={() => setDueDate(null)}
                    className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <input
                type="date"
                value={dueDate != null ? FormatUtils.formatIsoDate(dueDate) : ''}
                onChange={(e) => {
                  if (!e.target.value) setDueDate(null);
                  else setDueDate(FormatUtils.parseInputDateToLocalMillis(e.target.value));
                }}
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Notas (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <button
            type="button"
            disabled={!canSave}
            onClick={() => {
              onSave({
                id: initialLoan?.id ?? '',
                personName,
                direction,
                principalAmount: principal,
                paidAmount: paid,
                loanDate,
                dueDate,
                accountId: selectedAccountId || null,
                incomeCategoryId:
                  direction === LoanDirection.RECEIVED
                    ? selectedIncomeCategoryId || null
                    : null,
                expenseCategoryId:
                  direction === LoanDirection.GRANTED
                    ? selectedExpenseCategoryId || null
                    : null,
                transactionId: initialLoan?.transactionId ?? null,
                recordAccountMovement,
                notes,
              });
              onDismiss();
            }}
            className="w-full rounded-xl bg-[var(--primary)] py-3 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {initialLoan ? 'Actualizar préstamo' : 'Guardar préstamo'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const LoanPaymentModal: React.FC<{
  open: boolean;
  loan: LoanEntity | null;
  initialPayment: LoanPaymentEntity | null;
  remainingAmount: number;
  accounts: AccountEntity[];
  categories: CategoryEntity[];
  currencySymbol: string;
  onDismiss: () => void;
  onConfirmPayment: (input: {
    loan: LoanEntity;
    paymentId: string;
    amount: number;
    timestamp: number;
    accountId: string | null;
    categoryId: string | null;
    note: string;
  }) => void;
  onDeletePayment: (payment: LoanPaymentEntity) => void;
}> = ({
  open,
  loan,
  initialPayment,
  remainingAmount,
  accounts,
  categories,
  currencySymbol,
  onDismiss,
  onConfirmPayment,
  onDeletePayment,
}) => {
  const [amountText, setAmountText] = useState('');
  const [paymentDate, setPaymentDate] = useState(Date.now());
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [note, setNote] = useState('');

  const isReceivedLoan = loan?.direction === LoanDirection.RECEIVED;
  const matchingType = isReceivedLoan
    ? TransactionType.EXPENSE
    : TransactionType.INCOME;
  const matchingCategories = useMemo(
    () => categories.filter((c) => c.type === matchingType),
    [categories, matchingType],
  );

  useEffect(() => {
    if (!open || !loan) return;
    setAmountText(initialPayment ? String(initialPayment.amount) : '');
    setPaymentDate(initialPayment?.timestamp ?? Date.now());
    setNote(initialPayment?.note ?? '');

    const acc =
      (initialPayment?.accountId &&
      accounts.some((a) => a.id === initialPayment.accountId)
        ? initialPayment.accountId
        : null) ??
      (loan.accountId && accounts.some((a) => a.id === loan.accountId)
        ? loan.accountId
        : null) ??
      accounts[0]?.id ??
      '';
    setSelectedAccountId(acc);

    const preferredLoanCat = isReceivedLoan
      ? loan.expenseCategoryId
      : loan.incomeCategoryId;
    const cat =
      (initialPayment?.categoryId &&
      matchingCategories.some((c) => c.id === initialPayment.categoryId)
        ? initialPayment.categoryId
        : null) ??
      (preferredLoanCat &&
      matchingCategories.some((c) => c.id === preferredLoanCat)
        ? preferredLoanCat
        : null) ??
      (isReceivedLoan
        ? matchingCategories.find(
            (c) => c.name.toLowerCase() === 'pago de préstamos',
          )?.id
        : undefined) ??
      matchingCategories.find((c) => c.name.toLowerCase().includes('préstamo'))
        ?.id ??
      matchingCategories[0]?.id ??
      '';
    setSelectedCategoryId(cat);
  }, [open, loan, initialPayment, accounts, matchingCategories, isReceivedLoan]);

  if (!open || !loan) return null;

  const maxSuggested = initialPayment
    ? remainingAmount + initialPayment.amount
    : remainingAmount;
  const amount = Number(amountText) || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--on-surface)]">
            {initialPayment ? 'Editar abono' : 'Registrar abono'}
          </h2>
          <div className="flex items-center gap-1">
            {initialPayment && (
              <button
                type="button"
                onClick={() => {
                  onDeletePayment(initialPayment);
                  onDismiss();
                }}
                aria-label="Eliminar abono"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--error)] hover:bg-[var(--error-container)] cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
          {`${loan.personName} · Pendiente: ${FormatUtils.formatMoney(remainingAmount, currencySymbol)}`}
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              {`Monto del abono (${currencySymbol})`}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amountText}
              onChange={(e) => {
                const filtered = e.target.value.replace(',', '.');
                if (filtered === '' || /^\d*\.?\d{0,2}$/.test(filtered)) {
                  setAmountText(filtered);
                }
              }}
              placeholder="0.00"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
            {maxSuggested > 0 && (
              <button
                type="button"
                onClick={() => setAmountText(maxSuggested.toFixed(2))}
                className="mt-1.5 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
              >
                Completar saldo restante
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Fecha de abono
            </label>
            <input
              type="date"
              value={FormatUtils.formatIsoDate(paymentDate)}
              onChange={(e) =>
                setPaymentDate(
                  FormatUtils.parseInputDateToLocalMillis(e.target.value, paymentDate),
                )
              }
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              {isReceivedLoan ? 'Sale de la cuenta (pago)' : 'Entra a la cuenta (cobro)'}
            </span>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {accounts.map((acc) => {
                const selected = acc.id === selectedAccountId;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setSelectedAccountId(acc.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                        : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)]'
                    }`}
                  >
                    <CategoryIcon
                      iconKey={acc.iconKey}
                      size={15}
                      style={{ color: argbToCssHex(acc.colorHex) }}
                    />
                    <span>{acc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              {isReceivedLoan ? 'Categoría de gasto' : 'Categoría de ingreso'}
            </span>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {matchingCategories.map((cat) => {
                const selected = cat.id === selectedCategoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                        : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)]'
                    }`}
                  >
                    <CategoryIcon
                      iconKey={cat.iconKey}
                      size={15}
                      style={{ color: argbToCssHex(cat.colorHex) }}
                    />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Nota (opcional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={amount <= 0}
            onClick={() => {
              onConfirmPayment({
                loan,
                paymentId: initialPayment?.id ?? '',
                amount,
                timestamp: paymentDate,
                accountId: selectedAccountId || null,
                categoryId: selectedCategoryId || null,
                note,
              });
              onDismiss();
            }}
            className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
          >
            {initialPayment ? 'Guardar' : 'Registrar'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const CsvExportModal: React.FC<{
  open: boolean;
  onDismiss: () => void;
  onExport: (scope: CsvExportScope, mode: 'download' | 'share') => void;
}> = ({ open, onDismiss, onExport }) => {
  const [selectedScope, setSelectedScope] = useState<CsvExportScope>(
    CsvExportScope.FULL_REPORT,
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[var(--on-surface)]">
            Exportar datos a CSV
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <p className="mt-1.5 text-xs text-[var(--on-surface-variant)]">
          Selecciona qué información deseas incluir en el archivo compatible con Excel y Google Sheets.
        </p>

        <div className="mt-4 space-y-2">
          {Object.values(CsvExportScope).map((scope) => {
            const isSelected = scope === selectedScope;
            return (
              <button
                key={scope}
                type="button"
                onClick={() => setSelectedScope(scope)}
                className={`flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[var(--primary)] bg-[var(--primary-container)]/40'
                    : 'border-[var(--outline)] bg-[var(--surface)]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    isSelected ? 'border-[var(--primary)]' : 'border-[var(--on-surface-variant)]'
                  }`}
                >
                  {isSelected && (
                    <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                  )}
                </span>
                <span
                  className={`text-sm ${
                    isSelected
                      ? 'font-semibold text-[var(--on-surface)]'
                      : 'text-[var(--on-surface)]'
                  }`}
                >
                  {CsvExportScopeMeta[scope].title}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onExport(selectedScope, 'download');
              onDismiss();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] py-3 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 cursor-pointer"
          >
            <Download size={18} />
            <span>Descargar CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onExport(selectedScope, 'share');
              onDismiss();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-2.5 text-sm font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
          >
            <Share2 size={18} />
            <span>Compartir archivo CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
