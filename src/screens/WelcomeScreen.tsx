import React from 'react';
import { CheckCircle2, CloudOff, Loader2 } from 'lucide-react';

export const WelcomeScreen: React.FC<{
  isAuthBusy: boolean;
  onSignInWithGoogle: () => void;
  onContinueOffline: () => void;
}> = ({ isAuthBusy, onSignInWithGoogle, onContinueOffline }) => {
  const benefits = [
    'Tus cuentas, categorías y movimientos sincronizados en la nube con Firebase',
    'Préstamos conectados a tus cuentas con fecha de abono editable',
    'Reportes mensuales basados en movimientos reales, exportación CSV y respaldo JSON',
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 py-8">
      <div className="flex w-full max-w-[460px] flex-col items-center gap-5">
        <img
          src="/nivia-icon.png"
          alt="Logo de Nivia"
          className="h-[84px] w-[84px] rounded-[22px] border border-[var(--outline)] object-cover"
        />

        <div className="text-center">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--on-surface)]">
            Bienvenido a Nivia
          </h1>
          <p className="mt-2 text-sm text-[var(--on-surface-variant)]">
            Organiza tus cuentas, movimientos, préstamos y reportes personales con respaldo seguro en Firebase.
          </p>
        </div>

        <div className="w-full rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4.5">
          <div className="flex flex-col gap-2.5">
            {benefits.map((text) => (
              <div key={text} className="flex items-start gap-2.5">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-[var(--primary)]"
                />
                <span className="text-xs leading-relaxed text-[var(--on-surface)]">
                  {text}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5">
          <button
            type="button"
            disabled={isAuthBusy}
            onClick={onSignInWithGoogle}
            className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--on-primary)] transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {isAuthBusy ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
            )}
            <span>{isAuthBusy ? 'Conectando...' : 'Continuar con Google'}</span>
          </button>

          <button
            type="button"
            disabled={isAuthBusy}
            onClick={onContinueOffline}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--on-surface)] transition hover:bg-[var(--surface-variant)] disabled:opacity-60 cursor-pointer"
          >
            <CloudOff size={15} />
            <span>Continuar en modo local (sin cuenta)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
