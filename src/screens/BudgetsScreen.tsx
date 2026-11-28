import React, { useMemo, useState } from 'react';
import { Pencil, PieChart, Plus } from 'lucide-react';
import {
  BudgetHealth,
  CategoryEntity,
  TransactionType,
} from '../types/saldo';
import { useSaldo } from '../context/SaldoContext';
import { FormatUtils } from '../utils/format';
import {
  CategoryIconBadge,
  EmptyStateCard,
  MonthSwitcherPill,
  SaldoTopBar,
} from '../components/CommonComponents';

enum BudgetViewFilter {
  ALL = 'ALL',
  WITH_LIMIT = 'WITH_LIMIT',
  SAVED = 'SAVED',
  EXCEEDED = 'EXCEEDED',
}

const BudgetViewFilterLabels: Record<BudgetViewFilter, string> = {
  [BudgetViewFilter.ALL]: 'Todas',
  [BudgetViewFilter.WITH_LIMIT]: 'Con límite',
  [BudgetViewFilter.SAVED]: 'Con ahorro',
  [BudgetViewFilter.EXCEEDED]: 'Excedidas',
};

enum CategoryTypeFilter {
  ALL = 'ALL',
  EXPENSE = 'EXPENSE',
  INCOME = 'INCOME',
}

export const BudgetsScreen: React.FC<{
  onEditBudgetClick: (category: CategoryEntity) => void;
  onNewCategoryClick: () => void;
  onEditCategoryClick: (category: CategoryEntity) => void;
}> = ({ onEditBudgetClick, onNewCategoryClick, onEditCategoryClick }) => {
  const { uiState, toggleQuickDarkMode, previousMonth, nextMonth } = useSaldo();
  const [selectedTab, setSelectedTab] = useState<0 | 1>(0);
  const [budgetFilter, setBudgetFilter] = useState<BudgetViewFilter>(BudgetViewFilter.ALL);
  const [categoryTypeFilter, setCategoryTypeFilter] = useState<CategoryTypeFilter>(
    CategoryTypeFilter.ALL,
  );

  const expenseCategories = useMemo(
    () => uiState.categories.filter((c) => c.type === TransactionType.EXPENSE),
    [uiState.categories],
  );
  const incomeCategories = useMemo(
    () => uiState.categories.filter((c) => c.type === TransactionType.INCOME),
    [uiState.categories],
  );

  const filteredBudgets = useMemo(() => {
    switch (budgetFilter) {
      case BudgetViewFilter.ALL:
        return uiState.categoryBudgets;
      case BudgetViewFilter.WITH_LIMIT:
        return uiState.categoryBudgets.filter((b) => b.category.monthlyBudget > 0);
      case BudgetViewFilter.SAVED:
        return uiState.categoryBudgets.filter(
          (b) => b.category.monthlyBudget > 0 && b.spentAmount <= b.category.monthlyBudget,
        );
      case BudgetViewFilter.EXCEEDED:
        return uiState.categoryBudgets.filter((b) => b.health === BudgetHealth.EXCEEDED);
    }
  }, [uiState.categoryBudgets, budgetFilter]);

  const healthyCount = uiState.categoryBudgets.filter(
    (b) => b.health === BudgetHealth.HEALTHY,
  ).length;
  const cautionCount = uiState.categoryBudgets.filter(
    (b) => b.health === BudgetHealth.CAUTION,
  ).length;
  const exceededCount = uiState.categoryBudgets.filter(
    (b) => b.health === BudgetHealth.EXCEEDED,
  ).length;

  const totalRatio =
    uiState.totalBudgeted > 0
      ? Math.min(1, Math.max(0, uiState.totalSpentInBudgeted / uiState.totalBudgeted))
      : 0;
  const remaining = uiState.totalBudgeted - uiState.totalSpentInBudgeted;
  const barColor =
    uiState.totalBudgeted <= 0
      ? 'var(--primary)'
      : uiState.totalSpentInBudgeted >= uiState.totalBudgeted
        ? 'var(--expense)'
        : totalRatio >= 0.75
          ? 'var(--caution)'
          : 'var(--income)';

  return (
    <div className="mx-auto w-full max-w-[720px] pb-28">
      <SaldoTopBar
        title="Presupuestos"
        isDarkTheme={uiState.isDarkTheme}
        onToggleDarkMode={toggleQuickDarkMode}
        trailingAction={
          <button
            type="button"
            onClick={onNewCategoryClick}
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--primary-container)] px-3 py-2 text-xs font-semibold text-[var(--on-primary-container)] transition hover:opacity-90 cursor-pointer"
          >
            <Plus size={16} />
            <span>Categoría</span>
          </button>
        }
      />

      <div className="px-5 py-1">
        <div className="grid grid-cols-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] p-1">
          <button
            type="button"
            onClick={() => setSelectedTab(0)}
            className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
              selectedTab === 0
                ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                : 'text-[var(--on-surface-variant)]'
            }`}
          >
            Presupuesto mensual
          </button>
          <button
            type="button"
            onClick={() => setSelectedTab(1)}
            className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
              selectedTab === 1
                ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                : 'text-[var(--on-surface-variant)]'
            }`}
          >
            {`Categorías (${uiState.categories.length})`}
          </button>
        </div>
      </div>

      {selectedTab === 0 ? (
        <>
          <div className="flex justify-center px-5 py-2.5">
            <MonthSwitcherPill
              monthYear={uiState.selectedMonth}
              onPreviousMonth={previousMonth}
              onNextMonth={nextMonth}
            />
          </div>

          {/* Overall Budget Card */}
          <div className="px-5 py-1.5">
            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
                  Progreso mensual global
                </h2>
                <span className="font-mono-num text-[13px] font-bold" style={{ color: barColor }}>
                  {uiState.totalBudgeted > 0
                    ? `${Math.round((uiState.totalSpentInBudgeted / uiState.totalBudgeted) * 100)}%`
                    : 'Sin definir'}
                </span>
              </div>

              {uiState.totalBudgeted > 0 ? (
                <>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-variant)]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${totalRatio * 100}%`, backgroundColor: barColor }}
                    />
                  </div>

                  <div className="grid grid-cols-3 items-center rounded-xl bg-[var(--surface-variant)]/60 px-3 py-2.5">
                    <div>
                      <div className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                        Gasto actual
                      </div>
                      <div className="font-mono-num text-[13px] font-bold text-[var(--on-surface)]">
                        {FormatUtils.formatMoney(
                          uiState.totalSpentInBudgeted,
                          uiState.currencySymbol,
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-[var(--on-surface-variant)]">
                        Presupuesto
                      </div>
                      <div className="font-mono-num text-[13px] font-semibold text-[var(--on-surface)]">
                        {FormatUtils.formatMoney(uiState.totalBudgeted, uiState.currencySymbol)}
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className="inline-block rounded-md px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          color: remaining >= 0 ? 'var(--income)' : 'var(--expense)',
                          backgroundColor:
                            remaining >= 0 ? 'rgba(5, 150, 105, 0.16)' : 'rgba(225, 29, 72, 0.16)',
                        }}
                      >
                        {remaining >= 0 ? 'Ahorro' : 'Sobrepasado'}
                      </span>
                      <div
                        className="mt-0.5 font-mono-num text-[13px] font-bold"
                        style={{ color: remaining >= 0 ? 'var(--income)' : 'var(--expense)' }}
                      >
                        {FormatUtils.formatMoney(Math.abs(remaining), uiState.currencySymbol)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'rgba(5, 150, 105, 0.14)',
                        color: 'var(--income)',
                      }}
                    >
                      {`En rango: ${healthyCount}`}
                    </span>
                    <span
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'rgba(217, 119, 6, 0.14)',
                        color: 'var(--caution)',
                      }}
                    >
                      {`Alerta: ${cautionCount}`}
                    </span>
                    <span
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'rgba(225, 29, 72, 0.14)',
                        color: 'var(--expense)',
                      }}
                    >
                      {`Excedidos: ${exceededCount}`}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[var(--on-surface-variant)]">
                  Toca cualquier categoría abajo para asignar su límite mensual y comparar el gasto real con su barra de progreso.
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto px-5 py-2 no-scrollbar">
            {Object.values(BudgetViewFilter).map((filter) => {
              const active = budgetFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setBudgetFilter(filter)}
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)]'
                  }`}
                >
                  {BudgetViewFilterLabels[filter]}
                </button>
              );
            })}
          </div>

          <div className="space-y-3 px-5 pt-1">
            {filteredBudgets.length === 0 ? (
              <EmptyStateCard
                icon={<PieChart size={26} />}
                title={
                  budgetFilter === BudgetViewFilter.ALL
                    ? 'Sin categorías de gasto'
                    : 'Sin categorías en este filtro'
                }
                subtitle={
                  budgetFilter === BudgetViewFilter.ALL
                    ? 'Crea una categoría de gasto para configurar su presupuesto mensual.'
                    : 'Cambia el filtro o asigna límites mensuales a tus categorías de gasto.'
                }
              />
            ) : (
              filteredBudgets.map((item) => {
                const cat = item.category;
                const hasLimit = cat.monthlyBudget > 0;
                const rawPercent = hasLimit
                  ? Math.round((item.spentAmount / cat.monthlyBudget) * 100)
                  : 0;
                const statusColor =
                  item.health === BudgetHealth.NO_LIMIT
                    ? 'var(--on-surface-variant)'
                    : item.health === BudgetHealth.HEALTHY
                      ? 'var(--income)'
                      : item.health === BudgetHealth.CAUTION
                        ? 'var(--caution)'
                        : 'var(--expense)';
                const statusLabel =
                  item.health === BudgetHealth.NO_LIMIT
                    ? 'Sin límite'
                    : item.health === BudgetHealth.HEALTHY
                      ? 'En rango'
                      : item.health === BudgetHealth.CAUTION
                        ? 'Cerca del límite'
                        : 'Excedido';
                const isSaved = hasLimit && item.spentAmount <= cat.monthlyBudget;
                const outcomeColor = !hasLimit
                  ? 'var(--on-surface-variant)'
                  : isSaved
                    ? 'var(--income)'
                    : 'var(--expense)';
                const outcomeLabel = !hasLimit
                  ? 'Sin definir'
                  : isSaved
                    ? 'Ahorro'
                    : 'Sobrepasado';

                return (
                  <div
                    key={cat.id}
                    onClick={() => onEditBudgetClick(cat)}
                    className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5 transition hover:bg-[var(--surface-variant)]/40 cursor-pointer"
                  >
                    <div className="flex items-center">
                      <CategoryIconBadge iconKey={cat.iconKey} colorHex={cat.colorHex} />
                      <div className="ml-3 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[var(--on-surface)]">
                            {cat.name}
                          </span>
                          <span
                            className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                            style={{
                              color: statusColor,
                              backgroundColor: 'var(--surface-variant)',
                            }}
                          >
                            {hasLimit ? `${statusLabel} · ${rawPercent}%` : statusLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
                          {hasLimit
                            ? `Gastado: ${FormatUtils.formatMoney(item.spentAmount, uiState.currencySymbol)} · Límite: ${FormatUtils.formatMoney(cat.monthlyBudget, uiState.currencySymbol)}`
                            : `Gastado este mes: ${FormatUtils.formatMoney(item.spentAmount, uiState.currencySymbol)}`}
                        </div>
                      </div>
                      <div className="ml-2 shrink-0 text-right">
                        <div
                          className="font-mono-num text-sm font-bold"
                          style={{
                            color:
                              item.health === BudgetHealth.EXCEEDED
                                ? 'var(--expense)'
                                : 'var(--on-surface)',
                          }}
                        >
                          {FormatUtils.formatMoney(item.spentAmount, uiState.currencySymbol)}
                        </div>
                        <div
                          className="text-[11px]"
                          style={{
                            color: hasLimit ? 'var(--on-surface-variant)' : 'var(--primary)',
                          }}
                        >
                          {hasLimit
                            ? `de ${FormatUtils.formatMoney(cat.monthlyBudget, uiState.currencySymbol)}`
                            : 'Definir límite'}
                        </div>
                      </div>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-variant)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${(hasLimit ? item.progressRatio : 0) * 100}%`,
                          backgroundColor: hasLimit ? statusColor : 'var(--outline)',
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-3 items-center rounded-[10px] bg-[var(--surface-variant)]/50 px-2.5 py-2">
                      <div>
                        <div className="text-[11px] text-[var(--on-surface-variant)]">
                          Gasto actual
                        </div>
                        <div className="font-mono-num text-[13px] font-bold text-[var(--on-surface)]">
                          {FormatUtils.formatMoney(item.spentAmount, uiState.currencySymbol)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[var(--on-surface-variant)]">
                          Presupuesto
                        </div>
                        <div className="font-mono-num text-[13px] font-semibold text-[var(--on-surface)]">
                          {hasLimit
                            ? FormatUtils.formatMoney(cat.monthlyBudget, uiState.currencySymbol)
                            : 'Sin límite'}
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className="inline-block rounded-md px-2 py-0.5 text-[11px] font-bold"
                          style={{
                            color: outcomeColor,
                            backgroundColor: 'var(--surface)',
                          }}
                        >
                          {outcomeLabel}
                        </span>
                        {hasLimit && (
                          <div
                            className="mt-0.5 font-mono-num text-[13px] font-bold"
                            style={{ color: outcomeColor }}
                          >
                            {FormatUtils.formatMoney(
                              Math.abs(item.remainingAmount),
                              uiState.currencySymbol,
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className="font-medium"
                        style={{ color: hasLimit ? outcomeColor : 'var(--primary)' }}
                      >
                        {hasLimit
                          ? item.remainingAmount >= 0
                            ? `Ahorro disponible: ${FormatUtils.formatMoney(item.remainingAmount, uiState.currencySymbol)}`
                            : `Excedido por: ${FormatUtils.formatMoney(-item.remainingAmount, uiState.currencySymbol)}`
                          : 'Toca para fijar límite mensual'}
                      </span>
                      {hasLimit && (
                        <span className="text-[var(--on-surface-variant)]">
                          Toca para editar
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        <div className="px-5 pt-2.5 space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {[
              {
                key: CategoryTypeFilter.ALL,
                label: `Todas (${uiState.categories.length})`,
              },
              {
                key: CategoryTypeFilter.EXPENSE,
                label: `Gastos (${expenseCategories.length})`,
              },
              {
                key: CategoryTypeFilter.INCOME,
                label: `Ingresos (${incomeCategories.length})`,
              },
            ].map((f) => {
              const active = categoryTypeFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setCategoryTypeFilter(f.key)}
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {(categoryTypeFilter === CategoryTypeFilter.ALL ||
            categoryTypeFilter === CategoryTypeFilter.EXPENSE) && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 py-1">
                <span className="h-4.5 w-1 rounded-sm bg-[var(--expense)]" />
                <span className="text-sm font-bold text-[var(--on-surface)]">
                  {`Gastos (${expenseCategories.length})`}
                </span>
              </div>
              {expenseCategories.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => onEditCategoryClick(cat)}
                  className="flex items-center rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-3 transition hover:bg-[var(--surface-variant)]/40 cursor-pointer"
                >
                  <CategoryIconBadge iconKey={cat.iconKey} colorHex={cat.colorHex} />
                  <div className="ml-3 min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--on-surface)]">
                      {cat.name}
                    </div>
                    <div className="text-xs text-[var(--on-surface-variant)]">
                      {`Gasto${cat.monthlyBudget > 0 ? ` · Presupuesto: ${FormatUtils.formatMoney(cat.monthlyBudget, uiState.currencySymbol)}` : ''}`}
                    </div>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--surface-variant)] text-[var(--on-surface-variant)]">
                    <Pencil size={15} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {(categoryTypeFilter === CategoryTypeFilter.ALL ||
            categoryTypeFilter === CategoryTypeFilter.INCOME) && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-2 py-1">
                <span className="h-4.5 w-1 rounded-sm bg-[var(--income)]" />
                <span className="text-sm font-bold text-[var(--on-surface)]">
                  {`Ingresos (${incomeCategories.length})`}
                </span>
              </div>
              {incomeCategories.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => onEditCategoryClick(cat)}
                  className="flex items-center rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-3 transition hover:bg-[var(--surface-variant)]/40 cursor-pointer"
                >
                  <CategoryIconBadge iconKey={cat.iconKey} colorHex={cat.colorHex} />
                  <div className="ml-3 min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--on-surface)]">
                      {cat.name}
                    </div>
                    <div className="text-xs text-[var(--on-surface-variant)]">Ingreso</div>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--surface-variant)] text-[var(--on-surface-variant)]">
                    <Pencil size={15} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
