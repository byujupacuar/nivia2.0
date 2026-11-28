import {
  AccountEntity,
  AccountTypeMeta,
  CategoryEntity,
  LoanDirection,
  LoanEntity,
  TransactionEntity,
  TransactionType,
} from '../types/saldo';
import { FormatUtils, MonthYear, MonthYearUtils } from './format';

export enum CsvExportScope {
  MONTH_TRANSACTIONS = 'MONTH_TRANSACTIONS',
  ALL_TRANSACTIONS = 'ALL_TRANSACTIONS',
  LOANS = 'LOANS',
  FULL_REPORT = 'FULL_REPORT',
}

export const CsvExportScopeMeta: Record<
  CsvExportScope,
  { title: string; filePrefix: string }
> = {
  [CsvExportScope.MONTH_TRANSACTIONS]: {
    title: 'Movimientos del mes',
    filePrefix: 'saldo_movimientos_mes',
  },
  [CsvExportScope.ALL_TRANSACTIONS]: {
    title: 'Todos los movimientos',
    filePrefix: 'saldo_movimientos_completo',
  },
  [CsvExportScope.LOANS]: {
    title: 'Préstamos recibidos y otorgados',
    filePrefix: 'saldo_prestamos',
  },
  [CsvExportScope.FULL_REPORT]: {
    title: 'Reporte integral (Cuentas, Movimientos, Presupuestos y Préstamos)',
    filePrefix: 'saldo_reporte_integral',
  },
};

function escapeCsvField(raw: string): string {
  const neutralized =
    raw.length > 0 && ['=', '+', '-', '@', '\t', '\r'].includes(raw[0])
      ? `'${raw}`
      : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

function row(...fields: string[]): string {
  return fields.map(escapeCsvField).join(',');
}

export const CsvExporter = {
  buildCsvContent(params: {
    scope: CsvExportScope;
    monthYear: MonthYear;
    accounts: AccountEntity[];
    categories: CategoryEntity[];
    transactions: TransactionEntity[];
    loans: LoanEntity[];
    currencySymbol: string;
    startMillis?: number;
    endMillis?: number;
    periodLabel?: string;
  }): string {
    const {
      scope,
      monthYear,
      accounts,
      categories,
      transactions,
      loans,
      currencySymbol,
      startMillis,
      endMillis,
      periodLabel,
    } = params;

    const accountMap = new Map(accounts.map((a) => [a.id, a]));
    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const lines: string[] = [];

    const effectiveStart = startMillis ?? MonthYearUtils.startMillis(monthYear);
    const effectiveEnd = endMillis ?? MonthYearUtils.endMillis(monthYear);
    const effectiveLabel =
      periodLabel && periodLabel.trim().length > 0
        ? periodLabel
        : MonthYearUtils.formattedTitle(monthYear);

    if (scope === CsvExportScope.MONTH_TRANSACTIONS) {
      const filtered = transactions.filter(
        (t) => t.timestamp >= effectiveStart && t.timestamp <= effectiveEnd,
      );
      this.appendTransactionsSection(
        lines,
        filtered,
        accountMap,
        categoryMap,
        currencySymbol,
      );
    } else if (scope === CsvExportScope.ALL_TRANSACTIONS) {
      this.appendTransactionsSection(
        lines,
        transactions,
        accountMap,
        categoryMap,
        currencySymbol,
      );
    } else if (scope === CsvExportScope.LOANS) {
      this.appendLoansSection(lines, loans, currencySymbol);
    } else {
      const rangeTx = transactions.filter(
        (t) => t.timestamp >= effectiveStart && t.timestamp <= effectiveEnd,
      );
      lines.push(row('SECCIÓN', 'CUENTAS'));
      this.appendAccountsSection(lines, accounts, transactions, currencySymbol);
      lines.push('');
      lines.push(row('SECCIÓN', `MOVIMIENTOS (${effectiveLabel})`));
      this.appendTransactionsSection(
        lines,
        rangeTx,
        accountMap,
        categoryMap,
        currencySymbol,
      );
      lines.push('');
      lines.push(row('SECCIÓN', `PRESUPUESTOS POR CATEGORÍA (${effectiveLabel})`));
      this.appendBudgetsSection(lines, categories, rangeTx, currencySymbol);
      lines.push('');
      lines.push(row('SECCIÓN', 'PRÉSTAMOS RECIBIDOS Y OTORGADOS'));
      this.appendLoansSection(lines, loans, currencySymbol);
    }

    return `\uFEFF${lines.join('\n')}\n`;
  },

  appendAccountsSection(
    lines: string[],
    accounts: AccountEntity[],
    allTransactions: TransactionEntity[],
    currencySymbol: string,
  ): void {
    lines.push(row('ID', 'Cuenta', 'Tipo', 'Moneda', 'Saldo Inicial', 'Saldo Actual'));
    for (const acc of accounts) {
      const income = allTransactions
        .filter((t) => t.type === TransactionType.INCOME && t.accountId === acc.id)
        .reduce((s, t) => s + t.amount, 0);
      const expense = allTransactions
        .filter((t) => t.type === TransactionType.EXPENSE && t.accountId === acc.id)
        .reduce((s, t) => s + t.amount, 0);
      const transferIn = allTransactions
        .filter(
          (t) =>
            t.type === TransactionType.TRANSFER && t.destinationAccountId === acc.id,
        )
        .reduce((s, t) => s + t.amount, 0);
      const transferOut = allTransactions
        .filter((t) => t.type === TransactionType.TRANSFER && t.accountId === acc.id)
        .reduce((s, t) => s + t.amount, 0);
      const current =
        acc.initialBalance + income + transferIn - expense - transferOut;
      lines.push(
        row(
          acc.id,
          acc.name,
          AccountTypeMeta[acc.accountType].label,
          currencySymbol,
          acc.initialBalance.toFixed(2),
          current.toFixed(2),
        ),
      );
    }
  },

  appendTransactionsSection(
    lines: string[],
    transactions: TransactionEntity[],
    accountMap: Map<string, AccountEntity>,
    categoryMap: Map<string, CategoryEntity>,
    currencySymbol: string,
  ): void {
    lines.push(
      row(
        'ID',
        'Fecha',
        'Tipo',
        'Cuenta',
        'Categoría',
        'Concepto',
        'Moneda',
        'Monto',
        'Notas',
      ),
    );
    for (const tx of transactions) {
      const srcName = accountMap.get(tx.accountId)?.name ?? 'Cuenta principal';
      const dstName = tx.destinationAccountId
        ? accountMap.get(tx.destinationAccountId)?.name
        : undefined;
      const accountDisplay =
        tx.type === TransactionType.TRANSFER && dstName
          ? `${srcName} -> ${dstName}`
          : srcName;
      const catName =
        tx.type === TransactionType.TRANSFER
          ? 'Transferencia'
          : (tx.categoryId ? categoryMap.get(tx.categoryId)?.name : undefined) ??
            'Sin categoría';
      const typeLabel =
        tx.type === TransactionType.EXPENSE
          ? 'Gasto'
          : tx.type === TransactionType.INCOME
            ? 'Ingreso'
            : 'Transferencia';
      lines.push(
        row(
          tx.id,
          FormatUtils.formatIsoDate(tx.timestamp),
          typeLabel,
          accountDisplay,
          catName,
          tx.title,
          currencySymbol,
          tx.amount.toFixed(2),
          tx.notes,
        ),
      );
    }
  },

  appendBudgetsSection(
    lines: string[],
    categories: CategoryEntity[],
    monthTransactions: TransactionEntity[],
    currencySymbol: string,
  ): void {
    lines.push(
      row('Categoría', 'Moneda', 'Presupuesto Mensual', 'Gastado', 'Disponible', 'Uso %'),
    );
    const spentByCat = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type === TransactionType.EXPENSE && tx.categoryId) {
        spentByCat.set(tx.categoryId, (spentByCat.get(tx.categoryId) ?? 0) + tx.amount);
      }
    }

    for (const cat of categories.filter((c) => c.type === TransactionType.EXPENSE)) {
      const spent = spentByCat.get(cat.id) ?? 0;
      const budget = cat.monthlyBudget;
      const remaining = budget > 0 ? budget - spent : 0;
      const pct = budget > 0 ? (spent / budget) * 100 : 0;
      lines.push(
        row(
          cat.name,
          currencySymbol,
          budget.toFixed(2),
          spent.toFixed(2),
          remaining.toFixed(2),
          `${pct.toFixed(1)}%`,
        ),
      );
    }
  },

  appendLoansSection(
    lines: string[],
    loans: LoanEntity[],
    currencySymbol: string,
  ): void {
    lines.push(
      row(
        'ID',
        'Persona',
        'Dirección',
        'Moneda',
        'Monto Total',
        'Abonado',
        'Pendiente',
        'Estado',
        'Fecha Registro',
        'Vencimiento',
        'Notas',
      ),
    );
    for (const loan of loans) {
      const directionLabel =
        loan.direction === LoanDirection.GRANTED
          ? 'Otorgado (Me deben)'
          : 'Recibido (Debo)';
      const remaining = Math.max(0, loan.principalAmount - loan.paidAmount);
      const status = loan.settled || remaining <= 0 ? 'Saldado' : 'Pendiente';
      const dueStr = loan.dueDate ? FormatUtils.formatIsoDate(loan.dueDate) : '';
      lines.push(
        row(
          loan.id,
          loan.personName,
          directionLabel,
          currencySymbol,
          loan.principalAmount.toFixed(2),
          loan.paidAmount.toFixed(2),
          remaining.toFixed(2),
          status,
          FormatUtils.formatIsoDate(loan.loanDate),
          dueStr,
          loan.notes,
        ),
      );
    }
  },

  downloadFile(fileName: string, content: string, mimeType = 'text/csv;charset=utf-8;'): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  async shareCsvFile(fileName: string, content: string, title: string): Promise<'shared' | 'downloaded'> {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const file = new File([blob], fileName, { type: 'text/csv' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title,
        files: [file],
      });
      return 'shared';
    }
    this.downloadFile(fileName, content);
    return 'downloaded';
  },
};
