import React, { useRef } from 'react';
import {
  BellRing,
  Clock,
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  HardDriveUpload,
  LogOut,
  Pencil,
  Plus,
} from 'lucide-react';
import {
  AccountEntity,
  AccountTypeMeta,
  ThemeMode,
  ThemeModeLabels,
} from '../types/saldo';
import { useSaldo } from '../context/SaldoContext';
import { CurrencyCatalog, FormatUtils } from '../utils/format';
import { CategoryIconBadge, SaldoTopBar } from '../components/CommonComponents';

export const SettingsScreen: React.FC<{
  onAddAccountClick: () => void;
  onEditAccountClick: (account: AccountEntity) => void;
  onOpenCsvModal: () => void;
}> = ({ onAddAccountClick, onEditAccountClick, onOpenCsvModal }) => {
  const {
    uiState,
    signInWithGoogle,
    signOutGoogle,
    toggleQuickDarkMode,
    setThemeMode,
    setCurrencySymbol,
    returnToWelcomeScreen,
    exportJsonBackup,
    importJsonBackup,
    setReminderEnabled,
    setReminderTime,
    setReminderSkipIfLoggedToday,
    sendTestReminder,
  } = useSaldo();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const reminder = uiState.reminderSettings;
  const formattedTime = `${String(reminder.hour).padStart(2, '0')}:${String(reminder.minute).padStart(2, '0')}`;
  const cloudUser = uiState.cloudUser;

  return (
    <div className="mx-auto w-full max-w-[720px] pb-28 space-y-3">
      <SaldoTopBar
        title="Ajustes"
        isDarkTheme={uiState.isDarkTheme}
        onToggleDarkMode={toggleQuickDarkMode}
      />

      {/* Firebase Account & Cloud Sync Card */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-3">
          {uiState.isCloudSyncActive && cloudUser ? (
            <>
              <div className="flex items-center gap-3">
                {cloudUser.photoURL ? (
                  <img
                    src={cloudUser.photoURL}
                    alt={cloudUser.displayName ?? 'Usuario'}
                    className="h-11 w-11 shrink-0 rounded-full border border-[var(--outline)] object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary-container)] text-[var(--primary)]">
                    <Cloud size={20} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-base font-semibold text-[var(--on-surface)]">
                    {cloudUser.displayName || 'Cuenta de Google'}
                  </h2>
                  <p className="truncate text-xs text-[var(--on-surface-variant)]">
                    {cloudUser.email ?? 'Sincronización activa con Firebase'}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[var(--primary)]">
                    Sincronizado en tiempo real con Firebase Firestore
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={uiState.isAuthBusy}
                onClick={() => void signOutGoogle()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-2.5 text-xs font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] disabled:opacity-60 cursor-pointer"
              >
                <LogOut size={15} />
                <span>Cerrar sesión</span>
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary-container)] text-[var(--primary)]">
                  <CloudOff size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
                    Modo local (este navegador)
                  </h2>
                  <p className="text-xs text-[var(--on-surface-variant)]">
                    Conecta tu cuenta de Google para guardar y sincronizar tus finanzas en Firebase Firestore.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={uiState.isAuthBusy}
                  onClick={() => void signInWithGoogle()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] py-2.5 text-xs font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <Cloud size={15} />
                  <span>{uiState.isAuthBusy ? 'Conectando...' : 'Conectar con Google'}</span>
                </button>

                <button
                  type="button"
                  onClick={returnToWelcomeScreen}
                  className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-2.5 text-xs font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
                >
                  Ver pantalla de bienvenida
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Accounts Management Section */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
              Cuentas (Bancos y Efectivo)
            </h2>
            <button
              type="button"
              onClick={onAddAccountClick}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              <Plus size={15} />
              <span>Nueva</span>
            </button>
          </div>

          <div className="space-y-2">
            {uiState.accounts.map((accItem) => {
              const acc = accItem.account;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onEditAccountClick(acc)}
                  className="flex w-full items-center rounded-[14px] bg-[var(--surface-variant)]/50 px-3 py-2.5 text-left transition hover:bg-[var(--surface-variant)] cursor-pointer"
                >
                  <CategoryIconBadge
                    iconKey={acc.iconKey}
                    colorHex={acc.colorHex}
                    size={36}
                    iconSize={18}
                  />
                  <div className="ml-2.5 min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--on-surface)]">
                      {acc.name}
                    </div>
                    <div className="text-[11px] text-[var(--on-surface-variant)]">
                      {AccountTypeMeta[acc.accountType].label}
                    </div>
                  </div>
                  <span className="mr-2 font-mono-num text-[13px] font-medium text-[var(--on-surface)]">
                    {FormatUtils.formatMoney(accItem.currentBalance, uiState.currencySymbol)}
                  </span>
                  <Pencil size={15} className="shrink-0 text-[var(--on-surface-variant)]" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Theme Section */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
            Apariencia y modo oscuro
          </h2>
          <div className="grid grid-cols-3 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] p-1">
            {Object.values(ThemeMode).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                  uiState.themeMode === mode
                    ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                    : 'text-[var(--on-surface-variant)]'
                }`}
              >
                {ThemeModeLabels[mode]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Currency Section */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-2.5">
          <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
            Moneda
          </h2>
          <p className="text-xs text-[var(--on-surface-variant)]">
            Selecciona la divisa principal para mostrar tus saldos, movimientos y presupuestos.
          </p>
          <select
            value={uiState.currencySymbol}
            onChange={(e) => setCurrencySymbol(e.target.value)}
            aria-label="Moneda principal"
            className="w-full rounded-xl border border-[var(--outline)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--on-surface)] outline-none focus:border-[var(--primary)] cursor-pointer"
          >
            {CurrencyCatalog.options.map((opt) => (
              <option key={opt.code} value={opt.symbol}>
                {`${opt.symbol} · ${opt.name} (${opt.code})`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Movement Reminders Section */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-3">
          <div className="flex items-start gap-2.5">
            <BellRing size={20} className="mt-0.5 shrink-0 text-[var(--primary)]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
                Alertas para registrar movimientos
              </h2>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Recibe un recordatorio diario para anotar tus gastos, ingresos o abonos.
              </p>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-variant)]/50 px-3 py-2.5 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[var(--on-surface)]">
                Recordatorio diario
              </div>
              <div className="text-xs text-[var(--on-surface-variant)]">
                {reminder.enabled
                  ? `Activo todos los días a las ${formattedTime}`
                  : 'Desactivado'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={reminder.enabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold text-[var(--on-surface)]">
              <Clock size={16} />
              <span>Hora:</span>
              <input
                type="time"
                value={formattedTime}
                onChange={(e) => {
                  const [hh, mm] = e.target.value.split(':').map(Number);
                  if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                    setReminderTime(hh, mm);
                  }
                }}
                className="bg-transparent font-mono-num text-xs font-bold text-[var(--on-surface)] outline-none"
              />
            </label>

            <button
              type="button"
              onClick={sendTestReminder}
              className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-2.5 text-xs font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              Probar alerta
            </button>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-variant)]/35 px-3 py-2.5 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[var(--on-surface)]">
                Solo si no registré hoy
              </div>
              <div className="text-xs text-[var(--on-surface-variant)]">
                Omite la alerta si ya anotaste al menos un movimiento en el día.
              </div>
            </div>
            <input
              type="checkbox"
              checked={reminder.skipIfLoggedToday}
              onChange={(e) => setReminderSkipIfLoggedToday(e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)] cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* JSON Backup Export / Restore */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
              Respaldo portátil (JSON)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
              Exporta o restaura una copia completa de tus cuentas, categorías, movimientos y préstamos compatible con Nivia.
            </p>
            {uiState.lastBackupAt != null && (
              <p className="mt-1 text-xs font-medium text-[var(--primary)]">
                {`Último respaldo: ${FormatUtils.formatDateTime(uiState.lastBackupAt)} · Rev. ${uiState.lastBackupRevision}`}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={exportJsonBackup}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] py-2.5 text-xs font-semibold text-[var(--on-primary)] transition hover:opacity-90 cursor-pointer"
            >
              <Download size={16} />
              <span>Exportar respaldo</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-2.5 text-xs font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
            >
              <HardDriveUpload size={16} />
              <span>Restaurar JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    importJsonBackup(reader.result);
                  }
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* Export CSV Section */}
      <div className="px-5">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5 space-y-2.5">
          <h2 className="font-display text-base font-semibold text-[var(--on-surface)]">
            Exportación de datos (CSV)
          </h2>
          <p className="text-xs text-[var(--on-surface-variant)]">
            Genera archivos CSV con tus cuentas, gastos, ingresos, presupuestos o préstamos para abrirlos en Excel o Google Sheets.
          </p>
          <button
            type="button"
            onClick={onOpenCsvModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] py-3 text-sm font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] cursor-pointer"
          >
            <FileSpreadsheet size={18} />
            <span>Exportar o compartir CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
