import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Plus, Trash2, X } from 'lucide-react';
import {
  AccountEntity,
  AccountType,
  AccountTypeMeta,
  CategoryColorSwatches,
  CategoryEntity,
  TransactionEntity,
  TransactionType,
} from '../../types/saldo';
import { FormatUtils, argbToCssHex, argbToRgba } from '../../utils/format';
import { ACCOUNT_ICON_OPTIONS, CATEGORY_ICON_OPTIONS, CategoryIcon } from '../IconMapper';

export const TransactionEditorModal: React.FC<{
  open: boolean;
  initialTransaction: TransactionEntity | null;
  defaultType: TransactionType;
  accounts: AccountEntity[];
  categories: CategoryEntity[];
  currencySymbol: string;
  onDismiss: () => void;
  onSave: (input: {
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
  onDelete: (id: string) => void;
  onRequestNewCategory: (type: TransactionType.EXPENSE | TransactionType.INCOME) => void;
  onRequestNewAccount: () => void;
}> = ({
  open,
  initialTransaction,
  defaultType,
  accounts,
  categories,
  currencySymbol,
  onDismiss,
  onSave,
  onDelete,
  onRequestNewCategory,
  onRequestNewAccount,
}) => {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountText, setAmountText] = useState('');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [timestamp, setTimestamp] = useState<number>(Date.now());
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedDestAccountId, setSelectedDestAccountId] = useState('');

  useEffect(() => {
    if (!open) return;
    const initType = initialTransaction?.type ?? defaultType;
    setType(initType);
    setAmountText(initialTransaction ? String(initialTransaction.amount) : '');
    setTitle(
      initialTransaction?.title ??
        (defaultType === TransactionType.TRANSFER ? 'Transferencia' : ''),
    );
    setNotes(initialTransaction?.notes ?? '');
    setTimestamp(initialTransaction?.timestamp ?? Date.now());

    const srcAcc =
      initialTransaction?.accountId &&
      accounts.some((a) => a.id === initialTransaction.accountId)
        ? initialTransaction.accountId
        : (accounts[0]?.id ?? '');
    setSelectedAccountId(srcAcc);

    const destAcc =
      initialTransaction?.destinationAccountId &&
      accounts.some((a) => a.id === initialTransaction.destinationAccountId)
        ? initialTransaction.destinationAccountId
        : (accounts.find((a) => a.id !== srcAcc)?.id ?? accounts[0]?.id ?? '');
    setSelectedDestAccountId(destAcc);
  }, [open, initialTransaction, defaultType, accounts]);

  const matchingCategories = useMemo(
    () =>
      type === TransactionType.TRANSFER
        ? []
        : categories.filter((c) => c.type === type),
    [categories, type],
  );

  useEffect(() => {
    if (!open || type === TransactionType.TRANSFER) return;
    setSelectedCategoryId((prev) => {
      if (
        initialTransaction?.categoryId &&
        matchingCategories.some((c) => c.id === initialTransaction.categoryId)
      ) {
        return initialTransaction.categoryId;
      }
      if (prev && matchingCategories.some((c) => c.id === prev)) return prev;
      return matchingCategories[0]?.id ?? '';
    });
  }, [open, type, matchingCategories, initialTransaction]);

  if (!open) return null;

  const parsedAmount = Number(amountText) || 0;
  const canSave =
    parsedAmount > 0 &&
    Boolean(selectedAccountId) &&
    (type === TransactionType.TRANSFER
      ? accounts.length >= 2 &&
        Boolean(selectedDestAccountId) &&
        selectedDestAccountId !== selectedAccountId
      : title.trim().length > 0 && Boolean(selectedCategoryId));

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full sm:max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[var(--on-surface)]">
            {initialTransaction
              ? 'Editar movimiento'
              : type === TransactionType.TRANSFER
                ? 'Nueva transferencia'
                : 'Nuevo movimiento'}
          </h2>
          <div className="flex items-center gap-1">
            {initialTransaction && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialTransaction.id);
                  onDismiss();
                }}
                aria-label="Eliminar movimiento"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--error)] hover:bg-[var(--error-container)] cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Segmented Type Selector */}
        <div className="mt-4 grid grid-cols-3 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] p-1">
          {[
            { value: TransactionType.EXPENSE, label: 'Gasto' },
            { value: TransactionType.INCOME, label: 'Ingreso' },
            { value: TransactionType.TRANSFER, label: 'Transferir' },
          ].map((opt) => {
            const active = type === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setType(opt.value);
                  if (opt.value === TransactionType.TRANSFER) {
                    if (!title.trim()) setTitle('Transferencia');
                    if (
                      selectedDestAccountId === selectedAccountId ||
                      !selectedDestAccountId
                    ) {
                      setSelectedDestAccountId(
                        accounts.find((a) => a.id !== selectedAccountId)?.id ??
                          selectedAccountId,
                      );
                    }
                  } else if (title === 'Transferencia') {
                    setTitle('');
                  }
                }}
                className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                    : 'text-[var(--on-surface-variant)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              {`Monto (${currencySymbol})`}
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
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-base text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Concepto
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === TransactionType.TRANSFER
                  ? 'Ej. Retiro cajero, Pago tarjeta'
                  : 'Ej. Supermercado, Nómina, Café'
              }
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          {/* Source Account */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--on-surface-variant)]">
                {type === TransactionType.TRANSFER ? 'Cuenta origen' : 'Cuenta'}
              </span>
              <button
                type="button"
                onClick={onRequestNewAccount}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
              >
                <Plus size={14} /> Nueva cuenta
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {accounts.map((acc) => {
                const selected = acc.id === selectedAccountId;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setSelectedAccountId(acc.id);
                      if (
                        type === TransactionType.TRANSFER &&
                        selectedDestAccountId === acc.id
                      ) {
                        const other = accounts.find((a) => a.id !== acc.id);
                        if (other) setSelectedDestAccountId(other.id);
                      }
                    }}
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

          {type === TransactionType.TRANSFER ? (
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
                Cuenta destino
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {accounts.map((acc) => {
                  const selected = acc.id === selectedDestAccountId;
                  const disabled = acc.id === selectedAccountId;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedDestAccountId(acc.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        disabled
                          ? 'opacity-40 cursor-not-allowed border-[var(--outline)]'
                          : selected
                            ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)] cursor-pointer'
                            : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)] cursor-pointer'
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
              {accounts.length < 2 && (
                <p className="mt-1 text-xs text-[var(--error)]">
                  Necesitas al menos 2 cuentas para transferir. Crea otra cuenta arriba.
                </p>
              )}
              {accounts.length >= 2 && selectedDestAccountId === selectedAccountId && (
                <p className="mt-1 text-xs text-[var(--error)]">
                  La cuenta destino debe ser distinta a la cuenta origen.
                </p>
              )}
            </div>
          ) : (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--on-surface-variant)]">
                  Categoría
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onRequestNewCategory(
                      type === TransactionType.INCOME
                        ? TransactionType.INCOME
                        : TransactionType.EXPENSE,
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  <Plus size={14} /> Nueva categoría
                </button>
              </div>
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
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Fecha
            </label>
            <div className="relative flex items-center">
              <Calendar
                size={16}
                className="pointer-events-none absolute left-3.5 text-[var(--on-surface-variant)]"
              />
              <input
                type="date"
                value={FormatUtils.formatIsoDate(timestamp)}
                onChange={(e) =>
                  setTimestamp(FormatUtils.parseInputDateToLocalMillis(e.target.value, timestamp))
                }
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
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
                id: initialTransaction?.id ?? '',
                title,
                amount: parsedAmount,
                type,
                categoryId: type === TransactionType.TRANSFER ? null : selectedCategoryId,
                accountId: selectedAccountId,
                destinationAccountId:
                  type === TransactionType.TRANSFER ? selectedDestAccountId : null,
                timestamp,
                notes,
              });
              onDismiss();
            }}
            className="w-full rounded-xl bg-[var(--primary)] py-3 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {initialTransaction
              ? 'Actualizar movimiento'
              : type === TransactionType.TRANSFER
                ? 'Realizar transferencia'
                : 'Guardar movimiento'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AccountEditorModal: React.FC<{
  open: boolean;
  initialAccount: AccountEntity | null;
  currencySymbol: string;
  onDismiss: () => void;
  onSave: (input: {
    id: string;
    name: string;
    accountType: AccountType;
    initialBalance: number;
    colorHex: number;
    iconKey: string;
  }) => void;
  onDelete: (account: AccountEntity) => void;
}> = ({ open, initialAccount, currencySymbol, onDismiss, onSave, onDelete }) => {
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>(AccountType.BANK);
  const [balanceText, setBalanceText] = useState('');
  const [colorHex, setColorHex] = useState<number>(CategoryColorSwatches[1]);
  const [iconKey, setIconKey] = useState('bank');

  useEffect(() => {
    if (!open) return;
    const initType = initialAccount?.accountType ?? AccountType.BANK;
    setName(initialAccount?.name ?? '');
    setAccountType(initType);
    setBalanceText(
      initialAccount && initialAccount.initialBalance !== 0
        ? String(initialAccount.initialBalance)
        : '',
    );
    setColorHex(initialAccount?.colorHex ?? CategoryColorSwatches[1]);
    setIconKey(initialAccount?.iconKey ?? AccountTypeMeta[initType].defaultIconKey);
  }, [open, initialAccount]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--on-surface)]">
            {initialAccount ? 'Editar cuenta' : 'Nueva cuenta'}
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Nombre de la cuenta
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. BBVA Débito, Efectivo, Caja"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              Tipo de cuenta
            </span>
            <div className="flex flex-wrap gap-2">
              {Object.values(AccountType).map((t) => {
                const selected = accountType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setAccountType(t);
                      if (!initialAccount) {
                        setIconKey(AccountTypeMeta[t].defaultIconKey);
                      }
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                        : 'border-[var(--outline)] bg-[var(--bg)] text-[var(--on-surface)]'
                    }`}
                  >
                    {AccountTypeMeta[t].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              {`Saldo inicial (${currencySymbol})`}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={balanceText}
              onChange={(e) => {
                const filtered = e.target.value.replace(',', '.');
                if (
                  filtered === '' ||
                  filtered === '-' ||
                  /^-?\d*\.?\d{0,2}$/.test(filtered)
                ) {
                  setBalanceText(filtered);
                }
              }}
              placeholder="0.00"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              Color
            </span>
            <div className="flex flex-wrap gap-2.5">
              {CategoryColorSwatches.map((swatch) => {
                const isSelected = swatch === colorHex;
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColorHex(swatch)}
                    className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                    style={{
                      backgroundColor: argbToCssHex(swatch),
                      boxShadow: isSelected ? '0 0 0 3px var(--on-surface)' : 'none',
                    }}
                  >
                    {isSelected && <Check size={16} className="text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              Ícono
            </span>
            <div className="flex flex-wrap gap-2">
              {ACCOUNT_ICON_OPTIONS.map((opt) => {
                const isSelected = opt.key === iconKey;
                const cssColor = argbToCssHex(colorHex);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIconKey(opt.key)}
                    title={opt.label}
                    className="flex h-10 w-10 items-center justify-center rounded-xl transition cursor-pointer"
                    style={{
                      backgroundColor: isSelected
                        ? argbToRgba(colorHex, 0.2)
                        : 'var(--surface-variant)',
                      border: isSelected ? `1.5px solid ${cssColor}` : '1.5px solid transparent',
                      color: isSelected ? cssColor : 'var(--on-surface-variant)',
                    }}
                  >
                    <CategoryIcon iconKey={opt.key} size={18} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {initialAccount ? (
            <button
              type="button"
              onClick={() => {
                onDelete(initialAccount);
                onDismiss();
              }}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-[var(--error)] hover:bg-[var(--error-container)] cursor-pointer"
            >
              Eliminar
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!name.trim()}
              onClick={() => {
                onSave({
                  id: initialAccount?.id ?? '',
                  name,
                  accountType,
                  initialBalance: Number(balanceText) || 0,
                  colorHex,
                  iconKey,
                });
                onDismiss();
              }}
              className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CategoryEditorModal: React.FC<{
  open: boolean;
  initialCategory: CategoryEntity | null;
  defaultType: TransactionType.EXPENSE | TransactionType.INCOME;
  currencySymbol: string;
  onDismiss: () => void;
  onSave: (input: {
    id: string;
    name: string;
    colorHex: number;
    iconKey: string;
    type: TransactionType.EXPENSE | TransactionType.INCOME;
    monthlyBudget: number;
  }) => void;
  onDelete: (category: CategoryEntity) => void;
}> = ({
  open,
  initialCategory,
  defaultType,
  currencySymbol,
  onDismiss,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType.EXPENSE | TransactionType.INCOME>(defaultType);
  const [colorHex, setColorHex] = useState<number>(CategoryColorSwatches[0]);
  const [iconKey, setIconKey] = useState(CATEGORY_ICON_OPTIONS[0].key);
  const [budgetText, setBudgetText] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initialCategory?.name ?? '');
    setType(initialCategory?.type ?? defaultType);
    setColorHex(initialCategory?.colorHex ?? CategoryColorSwatches[0]);
    setIconKey(initialCategory?.iconKey ?? CATEGORY_ICON_OPTIONS[0].key);
    setBudgetText(
      initialCategory && initialCategory.monthlyBudget > 0
        ? String(initialCategory.monthlyBudget)
        : '',
    );
  }, [open, initialCategory, defaultType]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--on-surface)]">
            {initialCategory ? 'Editar categoría' : 'Nueva categoría'}
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] p-1">
            {[
              { value: TransactionType.EXPENSE, label: 'Gasto' },
              { value: TransactionType.INCOME, label: 'Ingreso' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setType(opt.value as TransactionType.EXPENSE | TransactionType.INCOME)
                }
                className={`rounded-lg py-1.5 text-sm font-semibold transition cursor-pointer ${
                  type === opt.value
                    ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                    : 'text-[var(--on-surface-variant)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
              Nombre de categoría
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </div>

          {type === TransactionType.EXPENSE && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
                {`Presupuesto mensual (${currencySymbol}, opcional)`}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={budgetText}
                onChange={(e) => {
                  const filtered = e.target.value.replace(',', '.');
                  if (filtered === '' || /^\d*\.?\d{0,2}$/.test(filtered)) {
                    setBudgetText(filtered);
                  }
                }}
                placeholder="Sin límite"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
              />
            </div>
          )}

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              Color
            </span>
            <div className="flex flex-wrap gap-2.5">
              {CategoryColorSwatches.map((swatch) => {
                const isSelected = swatch === colorHex;
                return (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColorHex(swatch)}
                    className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                    style={{
                      backgroundColor: argbToCssHex(swatch),
                      boxShadow: isSelected ? '0 0 0 3px var(--on-surface)' : 'none',
                    }}
                  >
                    {isSelected && <Check size={16} className="text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[var(--on-surface-variant)]">
              Ícono
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_ICON_OPTIONS.map((opt) => {
                const isSelected = opt.key === iconKey;
                const cssColor = argbToCssHex(colorHex);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIconKey(opt.key)}
                    title={opt.label}
                    className="flex h-10 w-10 items-center justify-center rounded-xl transition cursor-pointer"
                    style={{
                      backgroundColor: isSelected
                        ? argbToRgba(colorHex, 0.2)
                        : 'var(--surface-variant)',
                      border: isSelected ? `1.5px solid ${cssColor}` : '1.5px solid transparent',
                      color: isSelected ? cssColor : 'var(--on-surface-variant)',
                    }}
                  >
                    <CategoryIcon iconKey={opt.key} size={18} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          {initialCategory ? (
            <button
              type="button"
              onClick={() => {
                onDelete(initialCategory);
                onDismiss();
              }}
              className="rounded-xl px-3 py-2 text-sm font-semibold text-[var(--error)] hover:bg-[var(--error-container)] cursor-pointer"
            >
              Eliminar
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!name.trim()}
              onClick={() => {
                const budgetVal = Number(budgetText) || 0;
                onSave({
                  id: initialCategory?.id ?? '',
                  name,
                  colorHex,
                  iconKey,
                  type,
                  monthlyBudget: type === TransactionType.EXPENSE ? budgetVal : 0,
                });
                onDismiss();
              }}
              className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BudgetLimitModal: React.FC<{
  category: CategoryEntity | null;
  currencySymbol: string;
  onDismiss: () => void;
  onEditCategory: (category: CategoryEntity) => void;
  onSave: (category: CategoryEntity, newLimit: number) => void;
}> = ({ category, currencySymbol, onDismiss, onEditCategory, onSave }) => {
  const [budgetText, setBudgetText] = useState('');

  useEffect(() => {
    if (!category) return;
    setBudgetText(category.monthlyBudget > 0 ? String(category.monthlyBudget) : '');
  }, [category]);

  if (!category) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
        <h2 className="font-display text-lg font-semibold text-[var(--on-surface)]">
          {`Presupuesto: ${category.name}`}
        </h2>
        <p className="mt-2 text-xs text-[var(--on-surface-variant)]">
          Define un tope mensual para recibir alertas visuales de consumo. Déjalo vacío o en 0 para quitar el límite.
        </p>

        <div className="mt-3">
          <label className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]">
            {`Límite mensual (${currencySymbol})`}
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={budgetText}
            onChange={(e) => {
              const filtered = e.target.value.replace(',', '.');
              if (filtered === '' || /^\d*\.?\d{0,2}$/.test(filtered)) {
                setBudgetText(filtered);
              }
            }}
            placeholder="0.00"
            className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            onDismiss();
            onEditCategory(category);
          }}
          className="mt-3 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
        >
          Editar nombre, color o ícono de la categoría
        </button>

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
            onClick={() => {
              onSave(category, Number(budgetText) || 0);
              onDismiss();
            }}
            className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 cursor-pointer"
          >
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );
};
