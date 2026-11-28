import {
  CategoryEntity,
  CategorySliceUi,
  MonthlyBarPoint,
  TransactionEntity,
  TransactionType,
} from '../types/saldo';
import { MonthYear, MonthYearUtils } from './format';

export interface MovementReportSummary {
  monthIncome: number;
  monthExpense: number;
  monthNetBalance: number;
  movementCount: number;
  expenseCount: number;
  incomeCount: number;
  transferCount: number;
  expenseSlices: CategorySliceUi[];
  incomeSlices: CategorySliceUi[];
  sixMonthSeries: MonthlyBarPoint[];
}

export const ReportsCalculator = {
  calculateForRange(
    startMillis: number,
    endMillis: number,
    anchorMonth: MonthYear,
    allTransactions: TransactionEntity[],
    categoryMap: Map<string, CategoryEntity>,
  ): MovementReportSummary {
    const rangeStart = Math.min(startMillis, endMillis);
    const rangeEnd = Math.max(startMillis, endMillis);
    const txInRange = allTransactions.filter(
      (tx) => tx.timestamp >= rangeStart && tx.timestamp <= rangeEnd,
    );

    const incomeTxs = txInRange.filter((tx) => tx.type === TransactionType.INCOME);
    const expenseTxs = txInRange.filter((tx) => tx.type === TransactionType.EXPENSE);
    const transferTxs = txInRange.filter((tx) => tx.type === TransactionType.TRANSFER);

    const rangeIncome = incomeTxs.reduce((sum, tx) => sum + tx.amount, 0);
    const rangeExpense = expenseTxs.reduce((sum, tx) => sum + tx.amount, 0);

    const expenseSlices = this.buildCategorySlices(
      expenseTxs,
      rangeExpense,
      TransactionType.EXPENSE,
      categoryMap,
    );

    const incomeSlices = this.buildCategorySlices(
      incomeTxs,
      rangeIncome,
      TransactionType.INCOME,
      categoryMap,
    );

    const sixMonthSeries: MonthlyBarPoint[] = [];
    for (let stepsBack = 5; stepsBack >= 0; stepsBack--) {
      const m = MonthYearUtils.previous(anchorMonth, stepsBack);
      const s = MonthYearUtils.startMillis(m);
      const e = MonthYearUtils.endMillis(m);
      const mTx = allTransactions.filter((tx) => tx.timestamp >= s && tx.timestamp <= e);
      sixMonthSeries.push({
        year: m.year,
        month: m.month,
        incomeTotal: mTx
          .filter((tx) => tx.type === TransactionType.INCOME)
          .reduce((acc, tx) => acc + tx.amount, 0),
        expenseTotal: mTx
          .filter((tx) => tx.type === TransactionType.EXPENSE)
          .reduce((acc, tx) => acc + tx.amount, 0),
      });
    }

    return {
      monthIncome: rangeIncome,
      monthExpense: rangeExpense,
      monthNetBalance: rangeIncome - rangeExpense,
      movementCount: txInRange.length,
      expenseCount: expenseTxs.length,
      incomeCount: incomeTxs.length,
      transferCount: transferTxs.length,
      expenseSlices,
      incomeSlices,
      sixMonthSeries,
    };
  },

  buildCategorySlices(
    txs: TransactionEntity[],
    total: number,
    type: TransactionType.EXPENSE | TransactionType.INCOME,
    categoryMap: Map<string, CategoryEntity>,
  ): CategorySliceUi[] {
    if (total <= 0 || txs.length === 0) return [];
    const grouped = new Map<string, TransactionEntity[]>();
    for (const tx of txs) {
      const key = tx.categoryId ?? '__uncategorized__';
      const existing = grouped.get(key);
      if (existing) existing.push(tx);
      else grouped.set(key, [tx]);
    }

    const slices: CategorySliceUi[] = [];
    for (const [catId, list] of grouped.entries()) {
      const sum = list.reduce((acc, tx) => acc + tx.amount, 0);
      if (sum <= 0) continue;
      const cat =
        categoryMap.get(catId) ??
        ({
          id: catId,
          userId: '',
          name: 'Sin categoría',
          colorHex: type === TransactionType.INCOME ? 0xff059669 : 0xff64748b,
          iconKey: 'category',
          type,
          monthlyBudget: 0,
          defaultCategory: false,
        } satisfies CategoryEntity);
      slices.push({
        category: cat,
        amount: sum,
        percentage: (sum / total) * 100,
      });
    }
    return slices.sort((a, b) => b.amount - a.amount);
  },
};
