import React, { useEffect, useState } from 'react';
import { CategorySliceUi, MonthlyBarPoint } from '../types/saldo';
import { FormatUtils, MonthYearUtils, argbToCssHex, argbToRgba } from '../utils/format';

export const MonthlyDonutChart: React.FC<{
  slices: CategorySliceUi[];
  totalAmount: number;
  currencySymbol: string;
  centerLabel?: string;
}> = ({ slices, totalAmount, currencySymbol, centerLabel = 'Gasto total' }) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  useEffect(() => {
    setSelectedIndex(-1);
  }, [slices]);

  const selectedSlice = selectedIndex >= 0 ? slices[selectedIndex] : undefined;
  const size = 228;
  const cx = size / 2;
  const cy = size / 2;
  const strokeWidth = size * 0.16;
  const radius = size / 2 - strokeWidth / 2 - 8;
  const circumference = 2 * Math.PI * radius;

  // Build cumulative angles
  let cumulativeAngle = -90; // top start in degrees
  const segments = slices.map((slice, index) => {
    const rawSweep = (slice.percentage / 100) * 360;
    const gapDeg = slices.length > 1 ? 2.5 : 0;
    const drawSweep = Math.max(1, rawSweep - gapDeg);
    const startAngle = cumulativeAngle;
    const midAngleRad = ((startAngle + drawSweep / 2) * Math.PI) / 180;
    cumulativeAngle += rawSweep;
    return {
      slice,
      index,
      startAngle,
      drawSweep,
      midAngleRad,
      dashArray: `${(drawSweep / 360) * circumference} ${circumference}`,
      rotation: startAngle,
    };
  });

  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="select-none">
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="var(--surface-variant)"
            strokeWidth={strokeWidth}
            onClick={() => setSelectedIndex(-1)}
            className="cursor-pointer"
          />

          {segments.map(({ slice, index, dashArray, rotation }) => {
            const isSelected = index === selectedIndex;
            const color = argbToCssHex(slice.category.colorHex);
            const opacity = selectedIndex === -1 || isSelected ? 1 : 0.35;
            return (
              <circle
                key={slice.category.id}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={color}
                strokeOpacity={opacity}
                strokeWidth={isSelected ? strokeWidth + 6 : strokeWidth}
                strokeDasharray={dashArray}
                transform={`rotate(${rotation} ${cx} ${cy})`}
                onClick={() => setSelectedIndex((prev) => (prev === index ? -1 : index))}
                className="cursor-pointer transition-all duration-200"
              />
            );
          })}

          {segments.map(({ slice, midAngleRad }) => {
            if (slice.percentage < 7) return null;
            const lx = cx + radius * Math.cos(midAngleRad);
            const ly = cy + radius * Math.sin(midAngleRad);
            return (
              <text
                key={`lbl-${slice.category.id}`}
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                fontSize="11"
                fontWeight="700"
                pointerEvents="none"
              >
                {`${Math.round(slice.percentage)}%`}
              </text>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-x-7 flex flex-col items-center text-center">
          <span className="max-w-full truncate text-xs font-medium text-[var(--on-surface-variant)]">
            {selectedSlice ? selectedSlice.category.name : centerLabel}
          </span>
          <span className="mt-0.5 font-mono-num text-base font-bold text-[var(--on-surface)]">
            {FormatUtils.formatMoney(
              selectedSlice ? selectedSlice.amount : totalAmount,
              currencySymbol,
            )}
          </span>
          {selectedSlice && (
            <span
              className="text-[11px] font-semibold"
              style={{ color: argbToCssHex(selectedSlice.category.colorHex) }}
            >
              {`${selectedSlice.percentage.toFixed(1)}%`}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex w-full flex-col gap-2">
        {slices.map((slice, index) => {
          const isSelected = index === selectedIndex;
          const color = argbToCssHex(slice.category.colorHex);
          return (
            <button
              key={slice.category.id}
              type="button"
              onClick={() => setSelectedIndex((prev) => (prev === index ? -1 : index))}
              className="flex w-full items-center rounded-[14px] border px-3.5 py-2.5 text-left transition cursor-pointer"
              style={{
                backgroundColor: isSelected ? argbToRgba(slice.category.colorHex, 0.12) : 'var(--surface)',
                borderColor: isSelected ? color : 'var(--outline)',
              }}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="ml-2.5 flex-1 truncate text-sm font-medium text-[var(--on-surface)]">
                {slice.category.name}
              </span>
              <span className="mr-2.5 text-xs font-medium text-[var(--on-surface-variant)]">
                {`${slice.percentage.toFixed(1)}%`}
              </span>
              <span className="font-mono-num text-[13px] font-medium text-[var(--on-surface)]">
                {FormatUtils.formatMoney(slice.amount, currencySymbol)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SixMonthBarChart: React.FC<{
  points: MonthlyBarPoint[];
  currencySymbol: string;
}> = ({ points, currencySymbol }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, points.length - 1));

  useEffect(() => {
    setSelectedIdx(Math.max(0, points.length - 1));
  }, [points]);

  if (points.length === 0) return null;

  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.incomeTotal, p.expenseTotal)),
  );
  const safeIdx = Math.min(selectedIdx, points.length - 1);
  const selectedPoint = points[safeIdx] ?? points[points.length - 1];
  const selectedMonthYear = { year: selectedPoint.year, month: selectedPoint.month };

  return (
    <div className="flex w-full flex-col">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--income)]" />
            <span className="text-xs font-medium text-[var(--on-surface-variant)]">Ingresos</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--expense)]" />
            <span className="text-xs font-medium text-[var(--on-surface-variant)]">Gastos</span>
          </div>
        </div>

        <span className="rounded-full bg-[var(--surface-variant)] px-2.5 py-1 text-[11px] font-medium text-[var(--on-surface)]">
          {MonthYearUtils.formattedTitle(selectedMonthYear)}
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        <span className="font-mono-num text-[13px] font-medium text-[var(--income)]">
          {`+ ${FormatUtils.formatMoney(selectedPoint.incomeTotal, currencySymbol)}`}
        </span>
        <span className="font-mono-num text-[13px] font-medium text-[var(--expense)]">
          {`- ${FormatUtils.formatMoney(selectedPoint.expenseTotal, currencySymbol)}`}
        </span>
      </div>

      <div className="relative mt-3.5 h-40 w-full select-none">
        {/* Horizontal Grid Lines */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          {[0, 1, 2, 3].map((step) => (
            <div
              key={step}
              className={`w-full ${
                step < 3
                  ? 'border-t border-dashed border-[var(--outline)]'
                  : 'border-t border-[var(--outline)]'
              }`}
            />
          ))}
        </div>

        <div className="relative z-10 flex h-full w-full items-end">
          {points.map((pt, index) => {
            const isSelected = index === safeIdx;
            const incPct = Math.max(0, (pt.incomeTotal / maxVal) * 95);
            const expPct = Math.max(0, (pt.expenseTotal / maxVal) * 95);
            return (
              <button
                key={`${pt.year}-${pt.month}`}
                type="button"
                onClick={() => setSelectedIdx(index)}
                className="flex h-full flex-1 items-end justify-center gap-1 px-1 cursor-pointer"
                aria-label={MonthYearUtils.formattedTitle({ year: pt.year, month: pt.month })}
              >
                <div
                  className="w-3 sm:w-4 rounded-t-md bg-[var(--income)] transition-all duration-300"
                  style={{
                    height: `${incPct}%`,
                    opacity: isSelected ? 1 : 0.52,
                    minHeight: pt.incomeTotal > 0 ? '4px' : '0px',
                  }}
                />
                <div
                  className="w-3 sm:w-4 rounded-t-md bg-[var(--expense)] transition-all duration-300"
                  style={{
                    height: `${expPct}%`,
                    opacity: isSelected ? 1 : 0.52,
                    minHeight: pt.expenseTotal > 0 ? '4px' : '0px',
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex w-full">
        {points.map((pt, index) => {
          const isSelected = index === safeIdx;
          return (
            <button
              key={`x-${pt.year}-${pt.month}`}
              type="button"
              onClick={() => setSelectedIdx(index)}
              className={`flex-1 rounded-lg py-1 text-center text-[11px] transition cursor-pointer ${
                isSelected
                  ? 'font-bold text-[var(--on-surface)]'
                  : 'font-normal text-[var(--on-surface-variant)]'
              }`}
            >
              {MonthYearUtils.shortLabel({ year: pt.year, month: pt.month })}
            </button>
          );
        })}
      </div>
    </div>
  );
};
