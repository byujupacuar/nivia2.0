import React from 'react';
import { ChevronLeft, ChevronRight, Moon, Sun } from 'lucide-react';
import { MonthYear, MonthYearUtils, argbToCssHex, argbToRgba } from '../utils/format';
import { CategoryIcon } from './IconMapper';

export const SaldoTopBar: React.FC<{
  title: string;
  isDarkTheme: boolean;
  onToggleDarkMode: () => void;
  showLogo?: boolean;
  trailingAction?: React.ReactNode;
}> = ({ title, isDarkTheme, onToggleDarkMode, showLogo = false, trailingAction }) => {
  return (
    <header className="flex items-center justify-between px-5 py-3">
      <div className="flex items-center gap-2.5">
        {showLogo && (
          <img
            src="/nivia-icon.png"
            alt="Nivia logo"
            className="h-[34px] w-[34px] rounded-[10px] object-cover border border-[var(--outline)]"
          />
        )}
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--on-surface)]">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1.5">
        {trailingAction}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={isDarkTheme ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-variant)] text-[var(--on-surface-variant)] transition hover:opacity-90 cursor-pointer"
        >
          {isDarkTheme ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
    </header>
  );
};

export const MonthSwitcherPill: React.FC<{
  monthYear: MonthYear;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
}> = ({ monthYear, onPreviousMonth, onNextMonth }) => {
  return (
    <div className="inline-flex items-center justify-between rounded-full border border-[var(--outline)] bg-[var(--surface)] px-1.5 py-0.5 shadow-xs">
      <button
        type="button"
        onClick={onPreviousMonth}
        aria-label="Mes anterior"
        className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
      >
        <ChevronLeft size={20} />
      </button>
      <span className="px-3 text-sm font-semibold text-[var(--on-surface)]">
        {MonthYearUtils.formattedTitle(monthYear)}
      </span>
      <button
        type="button"
        onClick={onNextMonth}
        aria-label="Mes siguiente"
        className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
};

export const CategoryIconBadge: React.FC<{
  iconKey: string;
  colorHex: number;
  size?: number;
  iconSize?: number;
}> = ({ iconKey, colorHex, size = 42, iconSize = 20 }) => {
  const color = argbToCssHex(colorHex);
  const bg = argbToRgba(colorHex, 0.14);
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-[14px]"
      style={{ width: size, height: size, backgroundColor: bg }}
    >
      <CategoryIcon iconKey={iconKey} size={iconSize} style={{ color }} />
    </div>
  );
};

export const EmptyStateCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onActionClick?: () => void;
  className?: string;
}> = ({ icon, title, subtitle, actionLabel, onActionClick, className = '' }) => {
  return (
    <div
      className={`flex w-full flex-col items-center rounded-2xl border border-[var(--outline)] bg-[var(--surface)] px-6 py-8 text-center ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)]">
        {icon}
      </div>
      <h3 className="mt-3.5 font-display text-base font-semibold text-[var(--on-surface)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-[var(--on-surface-variant)]">{subtitle}</p>
      {actionLabel && onActionClick && (
        <button
          type="button"
          onClick={onActionClick}
          className="mt-4 rounded-xl bg-[var(--primary-container)] px-4 py-2 text-sm font-semibold text-[var(--on-primary-container)] transition hover:opacity-90 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export const SectionHeaderRow: React.FC<{
  title: string;
  actionLabel?: string | null;
  onActionClick?: () => void;
  className?: string;
}> = ({ title, actionLabel, onActionClick, className = '' }) => {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">{title}</h2>
      {actionLabel && onActionClick && (
        <button
          type="button"
          onClick={onActionClick}
          className="rounded-lg px-2 py-1.5 text-sm font-semibold text-[var(--primary)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
