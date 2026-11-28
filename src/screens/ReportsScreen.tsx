import React, { useState } from 'react';
import { Calendar, PieChart } from 'lucide-react';
import { ReportPeriodPreset, ReportPeriodPresetLabels } from '../types/saldo';
import { useSaldo } from '../context/SaldoContext';
import { FormatUtils } from '../utils/format';
import {
  EmptyStateCard,
  MonthSwitcherPill,
  SaldoTopBar,
} from '../components/CommonComponents';
import { MonthlyDonutChart, SixMonthBarChart } from '../components/Charts';

export const ReportsScreen: React.FC = () => {
  const {
    uiState,
    toggleQuickDarkMode,
    previousMonth,
    nextMonth,
    setReportPreset,
    setCustomReportDateRange,
  } = useSaldo();

  const [sliceTab, setSliceTab] = useState<0 | 1>(0);

  const savingsRate =
    uiState.reportIncome > 0
      ? Math.trunc(
          ((uiState.reportIncome - uiState.reportExpense) / uiState.reportIncome) * 100,
        )
      : 0;

  const showingExpenses = sliceTab === 0;
  const activeSlices = showingExpenses
    ? uiState.categorySlices
    : uiState.incomeCategorySlices;
  const activeTotal = showingExpenses ? uiState.reportExpense : uiState.reportIncome;

  return (
    <div className="mx-auto w-full max-w-[720px] pb-28">
      <SaldoTopBar
        title="Reportes"
        isDarkTheme={uiState.isDarkTheme}
        onToggleDarkMode={toggleQuickDarkMode}
      />

      <div className="flex gap-2 overflow-x-auto px-5 py-1 no-scrollbar">
        {Object.values(ReportPeriodPreset).map((preset) => {
          const active = uiState.reportPreset === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => setReportPreset(preset)}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)]'
              }`}
            >
              {ReportPeriodPresetLabels[preset]}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 px-5 py-2">
        {uiState.reportPreset === ReportPeriodPreset.MONTH ? (
          <MonthSwitcherPill
            monthYear={uiState.selectedMonth}
            onPreviousMonth={previousMonth}
            onNextMonth={nextMonth}
          />
        ) : (
          <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--on-surface)]">
              <Calendar size={15} className="shrink-0 text-[var(--on-surface-variant)]" />
              <span className="shrink-0 text-[var(--on-surface-variant)]">Desde:</span>
              <input
                type="date"
                value={FormatUtils.formatIsoDate(uiState.reportStartMillis)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const newStart = FormatUtils.parseInputDateToLocalMillis(e.target.value);
                  setCustomReportDateRange(newStart, uiState.reportEndMillis);
                }}
                className="w-full bg-transparent text-xs font-semibold text-[var(--on-surface)] outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--on-surface)]">
              <Calendar size={15} className="shrink-0 text-[var(--on-surface-variant)]" />
              <span className="shrink-0 text-[var(--on-surface-variant)]">Hasta:</span>
              <input
                type="date"
                value={FormatUtils.formatIsoDate(uiState.reportEndMillis)}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const newEnd = FormatUtils.parseInputDateToLocalMillis(e.target.value);
                  setCustomReportDateRange(uiState.reportStartMillis, newEnd);
                }}
                className="w-full bg-transparent text-xs font-semibold text-[var(--on-surface)] outline-none"
              />
            </label>
          </div>
        )}

        <p className="text-center text-xs text-[var(--on-surface-variant)]">
          {`Basado en tus movimientos reales (${uiState.reportMovementCount} · ${uiState.reportPeriodLabel}).`}
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-2.5 px-5 py-2">
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
          <div className="text-xs font-medium text-[var(--on-surface-variant)]">
            {`Ingresos (${uiState.reportIncomeCount})`}
          </div>
          <div className="mt-1 font-mono-num text-base font-bold text-[var(--income)]">
            {FormatUtils.formatMoney(uiState.reportIncome, uiState.currencySymbol)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
          <div className="text-xs font-medium text-[var(--on-surface-variant)]">
            {`Gastos (${uiState.reportExpenseCount})`}
          </div>
          <div className="mt-1 font-mono-num text-base font-bold text-[var(--expense)]">
            {FormatUtils.formatMoney(uiState.reportExpense, uiState.currencySymbol)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
          <div className="text-xs font-medium text-[var(--on-surface-variant)]">
            Ahorro neto
          </div>
          <div
            className="mt-1 font-mono-num text-base font-bold"
            style={{
              color: uiState.reportNetBalance >= 0 ? 'var(--income)' : 'var(--expense)',
            }}
          >
            {FormatUtils.formatMoney(uiState.reportNetBalance, uiState.currencySymbol)}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
          <div className="text-xs font-medium text-[var(--on-surface-variant)]">
            Tasa ahorro
          </div>
          <div
            className="mt-1 font-mono-num text-base font-bold"
            style={{
              color: savingsRate >= 0 ? 'var(--primary)' : 'var(--expense)',
            }}
          >
            {`${savingsRate}%`}
          </div>
        </div>
      </div>

      {/* Category Donut Card */}
      <div className="px-5 py-2">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
              {showingExpenses ? 'Gastos por categoría' : 'Ingresos por categoría'}
            </h2>
            <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
              {`Toca un segmento o categoría para inspeccionar el detalle en ${uiState.reportPeriodLabel}.`}
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] p-1">
            <button
              type="button"
              onClick={() => setSliceTab(0)}
              className={`rounded-lg py-1.5 text-sm font-semibold transition cursor-pointer ${
                showingExpenses
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                  : 'text-[var(--on-surface-variant)]'
              }`}
            >
              {`Gastos (${uiState.reportExpenseCount})`}
            </button>
            <button
              type="button"
              onClick={() => setSliceTab(1)}
              className={`rounded-lg py-1.5 text-sm font-semibold transition cursor-pointer ${
                !showingExpenses
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                  : 'text-[var(--on-surface-variant)]'
              }`}
            >
              {`Ingresos (${uiState.reportIncomeCount})`}
            </button>
          </div>

          {activeSlices.length === 0 ? (
            <EmptyStateCard
              icon={<PieChart size={26} />}
              title={
                showingExpenses
                  ? `Sin gastos en ${uiState.reportPeriodLabel}`
                  : `Sin ingresos en ${uiState.reportPeriodLabel}`
              }
              subtitle={
                showingExpenses
                  ? 'Registra gastos para visualizar la distribución por categoría.'
                  : 'Registra ingresos para visualizar la distribución por categoría.'
              }
            />
          ) : (
            <MonthlyDonutChart
              slices={activeSlices}
              totalAmount={activeTotal}
              currencySymbol={uiState.currencySymbol}
              centerLabel={showingExpenses ? 'Gasto total' : 'Ingreso total'}
            />
          )}
        </div>
      </div>

      {/* 6-Month Bar Chart Card */}
      <div className="px-5 py-2">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
              Tendencia últimos 6 meses
            </h2>
            <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
              Comparativa mensual basada en ingresos y gastos reales.
            </p>
          </div>
          <SixMonthBarChart
            points={uiState.sixMonthSeries}
            currencySymbol={uiState.currencySymbol}
          />
        </div>
      </div>
    </div>
  );
};
