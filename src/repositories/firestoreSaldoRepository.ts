import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
  WriteBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  AccountEntity,
  CategoryEntity,
  DefaultSaldoSeeds,
  LoanDirection,
  LoanEntity,
  LoanPaymentEntity,
  SaldoBackupPayload,
  ThemeMode,
  TransactionEntity,
  TransactionType,
  UserSettingsEntity,
} from '../types/saldo';
import { LocalPreferences, LocalRepositoryOps, LocalStoreSnapshot } from './localSaldoRepository';
import {
  makeSafeDocId,
  sanitizeAccountForBlueprint,
  sanitizeCategoryForBlueprint,
  sanitizeDocId,
  sanitizeLoanForBlueprint,
  sanitizeLoanPaymentForBlueprint,
  sanitizeSettingsForBlueprint,
  sanitizeTransactionForBlueprint,
} from '../utils/blueprintValidation';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';

const BATCH_LIMIT = 400;

interface BatchOp {
  apply: (batch: WriteBatch) => void;
}

async function commitBatchedOps(ops: BatchOp[], path: string): Promise<void> {
  if (ops.length === 0) return;
  try {
    for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
      const slice = ops.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const op of slice) {
        op.apply(batch);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function userCol(uid: string, name: string) {
  return collection(db, 'users', uid, name);
}

function userDoc(uid: string, name: string, id: string) {
  return doc(db, 'users', uid, name, id);
}

export interface FirestoreSyncCallbacks {
  onAccounts: (accounts: AccountEntity[]) => void;
  onCategories: (categories: CategoryEntity[]) => void;
  onTransactions: (transactions: TransactionEntity[]) => void;
  onLoans: (loans: LoanEntity[]) => void;
  onLoanPayments: (payments: LoanPaymentEntity[]) => void;
  onSettings: (settings: UserSettingsEntity | null) => void;
  onError: (error: Error) => void;
}

function mapAccountDoc(raw: Record<string, unknown>, id: string, uid: string): AccountEntity {
  return sanitizeAccountForBlueprint(
    {
      id: typeof raw.id === 'string' ? raw.id : id,
      name: String(raw.name ?? 'Cuenta'),
      accountType: raw.accountType as AccountEntity['accountType'],
      initialBalance: Number(raw.initialBalance ?? 0),
      colorHex: Number(raw.colorHex ?? 0xff059669),
      iconKey: String(raw.iconKey ?? 'wallet'),
      defaultAccount: Boolean(raw.defaultAccount),
    },
    uid,
  );
}

function mapCategoryDoc(raw: Record<string, unknown>, id: string, uid: string): CategoryEntity {
  return sanitizeCategoryForBlueprint(
    {
      id: typeof raw.id === 'string' ? raw.id : id,
      name: String(raw.name ?? 'Categoría'),
      colorHex: Number(raw.colorHex ?? 0xff059669),
      iconKey: String(raw.iconKey ?? 'category'),
      type: raw.type as CategoryEntity['type'],
      monthlyBudget: Number(raw.monthlyBudget ?? 0),
      defaultCategory: Boolean(raw.defaultCategory),
    },
    uid,
  );
}

function mapTransactionDoc(
  raw: Record<string, unknown>,
  id: string,
  uid: string,
): TransactionEntity {
  return sanitizeTransactionForBlueprint(
    {
      id: typeof raw.id === 'string' ? raw.id : id,
      title: String(raw.title ?? 'Movimiento'),
      amount: Number(raw.amount ?? 0.01),
      type: raw.type as TransactionEntity['type'],
      categoryId: typeof raw.categoryId === 'string' ? raw.categoryId : null,
      accountId: String(raw.accountId ?? ''),
      destinationAccountId:
        typeof raw.destinationAccountId === 'string' ? raw.destinationAccountId : null,
      timestamp: Number(raw.timestamp ?? Date.now()),
      notes: String(raw.notes ?? ''),
    },
    uid,
  );
}

function mapLoanDoc(raw: Record<string, unknown>, id: string, uid: string): LoanEntity {
  return sanitizeLoanForBlueprint(
    {
      id: typeof raw.id === 'string' ? raw.id : id,
      personName: String(raw.personName ?? 'Persona'),
      direction: raw.direction as LoanEntity['direction'],
      principalAmount: Number(raw.principalAmount ?? 0.01),
      paidAmount: Number(raw.paidAmount ?? 0),
      loanDate: Number(raw.loanDate ?? Date.now()),
      dueDate: typeof raw.dueDate === 'number' ? raw.dueDate : null,
      notes: String(raw.notes ?? ''),
      settled: Boolean(raw.settled),
      accountId: typeof raw.accountId === 'string' ? raw.accountId : null,
      incomeCategoryId:
        typeof raw.incomeCategoryId === 'string' ? raw.incomeCategoryId : null,
      expenseCategoryId:
        typeof raw.expenseCategoryId === 'string' ? raw.expenseCategoryId : null,
      transactionId: typeof raw.transactionId === 'string' ? raw.transactionId : null,
    },
    uid,
  );
}

function mapLoanPaymentDoc(
  raw: Record<string, unknown>,
  id: string,
  uid: string,
): LoanPaymentEntity {
  return sanitizeLoanPaymentForBlueprint(
    {
      id: typeof raw.id === 'string' ? raw.id : id,
      loanId: String(raw.loanId ?? ''),
      amount: Number(raw.amount ?? 0.01),
      timestamp: Number(raw.timestamp ?? Date.now()),
      note: String(raw.note ?? ''),
      accountId: typeof raw.accountId === 'string' ? raw.accountId : null,
      categoryId: typeof raw.categoryId === 'string' ? raw.categoryId : null,
      transactionId: typeof raw.transactionId === 'string' ? raw.transactionId : null,
    },
    uid,
  );
}

function mapSettingsDoc(
  raw: Record<string, unknown>,
  id: string,
  uid: string,
): UserSettingsEntity {
  return sanitizeSettingsForBlueprint(
    {
      id: typeof raw.id === 'string' ? raw.id : id,
      currencySymbol: String(raw.currencySymbol ?? '$'),
      themeMode: (raw.themeMode as ThemeMode) ?? ThemeMode.SYSTEM,
      pcWebAppUrl: String(raw.pcWebAppUrl ?? ''),
    },
    uid,
  );
}

export const FirestoreSaldoRepository = {
  subscribeUserCollections(uid: string, callbacks: FirestoreSyncCallbacks): Unsubscribe {
    const reportErr = (err: unknown, op: OperationType, path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    };

    const unsubs: Unsubscribe[] = [];

    const accPath = `users/${uid}/accounts`;
    unsubs.push(
      onSnapshot(
        query(userCol(uid, 'accounts'), where('userId', '==', uid)),
        (snap) => {
          callbacks.onAccounts(
            snap.docs.map((d) => mapAccountDoc(d.data() as Record<string, unknown>, d.id, uid)),
          );
        },
        (err) => reportErr(err, OperationType.LIST, accPath),
      ),
    );

    const catPath = `users/${uid}/categories`;
    unsubs.push(
      onSnapshot(
        query(userCol(uid, 'categories'), where('userId', '==', uid)),
        (snap) => {
          callbacks.onCategories(
            snap.docs.map((d) => mapCategoryDoc(d.data() as Record<string, unknown>, d.id, uid)),
          );
        },
        (err) => reportErr(err, OperationType.LIST, catPath),
      ),
    );

    const txPath = `users/${uid}/transactions`;
    unsubs.push(
      onSnapshot(
        query(userCol(uid, 'transactions'), where('userId', '==', uid)),
        (snap) => {
          callbacks.onTransactions(
            snap.docs.map((d) =>
              mapTransactionDoc(d.data() as Record<string, unknown>, d.id, uid),
            ),
          );
        },
        (err) => reportErr(err, OperationType.LIST, txPath),
      ),
    );

    const loanPath = `users/${uid}/loans`;
    unsubs.push(
      onSnapshot(
        query(userCol(uid, 'loans'), where('userId', '==', uid)),
        (snap) => {
          callbacks.onLoans(
            snap.docs.map((d) => mapLoanDoc(d.data() as Record<string, unknown>, d.id, uid)),
          );
        },
        (err) => reportErr(err, OperationType.LIST, loanPath),
      ),
    );

    const payPath = `users/${uid}/loanPayments`;
    unsubs.push(
      onSnapshot(
        query(userCol(uid, 'loanPayments'), where('userId', '==', uid)),
        (snap) => {
          callbacks.onLoanPayments(
            snap.docs.map((d) =>
              mapLoanPaymentDoc(d.data() as Record<string, unknown>, d.id, uid),
            ),
          );
        },
        (err) => reportErr(err, OperationType.LIST, payPath),
      ),
    );

    const settingsListPath = `users/${uid}/settings`;
    unsubs.push(
      onSnapshot(
        query(userCol(uid, 'settings'), where('userId', '==', uid)),
        (snap) => {
          const prefDoc = snap.docs.find((d) => d.id === 'preferences') ?? snap.docs[0];
          callbacks.onSettings(
            prefDoc
              ? mapSettingsDoc(prefDoc.data() as Record<string, unknown>, prefDoc.id, uid)
              : null,
          );
        },
        (err) => reportErr(err, OperationType.LIST, settingsListPath),
      ),
    );

    return () => {
      for (const u of unsubs) u();
    };
  },

  async ensureInitialUserSeed(
    uid: string,
    localSnapshot: LocalStoreSnapshot,
    localPrefs: LocalPreferences,
  ): Promise<void> {
    const accPath = `users/${uid}/accounts`;
    let existingAccountsEmpty = false;
    try {
      const existingSnap = await getDocs(
        query(userCol(uid, 'accounts'), where('userId', '==', uid), limit(1)),
      );
      existingAccountsEmpty = existingSnap.empty;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, accPath);
    }

    const prefRef = userDoc(uid, 'settings', 'preferences');
    const prefPath = `users/${uid}/settings/preferences`;
    let prefExists = false;
    try {
      const prefSnap = await getDoc(prefRef);
      prefExists = prefSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, prefPath);
    }

    const ops: BatchOp[] = [];

    if (existingAccountsEmpty) {
      const hasLocalActivity =
        localSnapshot.transactions.length > 0 || localSnapshot.loans.length > 0;

      const sourceAccounts =
        hasLocalActivity && localSnapshot.accounts.length > 0
          ? localSnapshot.accounts
          : DefaultSaldoSeeds.defaultAccounts(uid);

      const sourceCategories =
        hasLocalActivity && localSnapshot.categories.length > 0
          ? localSnapshot.categories
          : DefaultSaldoSeeds.defaultCategories(uid);

      for (const acc of sourceAccounts) {
        const clean = sanitizeAccountForBlueprint(acc, uid);
        ops.push({
          apply: (batch) =>
            batch.set(userDoc(uid, 'accounts', clean.id), {
              ...clean,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
        });
      }

      for (const cat of sourceCategories) {
        const clean = sanitizeCategoryForBlueprint(cat, uid);
        ops.push({
          apply: (batch) =>
            batch.set(userDoc(uid, 'categories', clean.id), {
              ...clean,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
        });
      }

      if (hasLocalActivity) {
        for (const tx of localSnapshot.transactions) {
          const clean = sanitizeTransactionForBlueprint(tx, uid);
          ops.push({
            apply: (batch) =>
              batch.set(userDoc(uid, 'transactions', clean.id), {
                ...clean,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }),
          });
        }
        for (const loan of localSnapshot.loans) {
          const clean = sanitizeLoanForBlueprint(loan, uid);
          ops.push({
            apply: (batch) =>
              batch.set(userDoc(uid, 'loans', clean.id), {
                ...clean,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }),
          });
        }
        // Loan payments queued after loans so existsAfter() finds every parent loan
        for (const pay of localSnapshot.loanPayments) {
          const clean = sanitizeLoanPaymentForBlueprint(pay, uid);
          ops.push({
            apply: (batch) =>
              batch.set(userDoc(uid, 'loanPayments', clean.id), {
                ...clean,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }),
          });
        }
      }
    }

    if (!prefExists) {
      const cleanSettings = sanitizeSettingsForBlueprint(
        {
          id: 'preferences',
          currencySymbol: localPrefs.currencySymbol || '$',
          themeMode: localPrefs.themeMode || ThemeMode.SYSTEM,
          pcWebAppUrl: localPrefs.pcWebAppUrl || '',
        },
        uid,
      );
      ops.push({
        apply: (batch) =>
          batch.set(prefRef, {
            ...cleanSettings,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
      });
    }

    await commitBatchedOps(ops, `users/${uid}`);
  },

  async saveAccount(
    uid: string,
    input: Omit<AccountEntity, 'userId'>,
    isExisting: boolean,
  ): Promise<void> {
    const id = input.id.trim() ? sanitizeDocId(input.id, 'acc') : makeSafeDocId('acc');
    const clean = sanitizeAccountForBlueprint({ ...input, id }, uid);
    const path = `users/${uid}/accounts/${clean.id}`;
    const ref = userDoc(uid, 'accounts', clean.id);
    try {
      if (isExisting) {
        await updateDoc(ref, {
          name: clean.name,
          accountType: clean.accountType,
          initialBalance: clean.initialBalance,
          colorHex: clean.colorHex,
          iconKey: clean.iconKey,
          defaultAccount: clean.defaultAccount,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  },

  async deleteAccountSafely(
    uid: string,
    account: AccountEntity,
    snapshot: LocalStoreSnapshot,
  ): Promise<void> {
    if (snapshot.accounts.length <= 1) {
      throw new Error('Debe existir al menos una cuenta activa.');
    }
    const fallback =
      snapshot.accounts.find((a) => a.id !== account.id && a.defaultAccount) ??
      snapshot.accounts.find((a) => a.id !== account.id)!;

    const ops: BatchOp[] = [];
    for (const tx of snapshot.transactions) {
      if (tx.accountId === account.id || tx.destinationAccountId === account.id) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'transactions', tx.id), {
              accountId: tx.accountId === account.id ? fallback.id : tx.accountId,
              destinationAccountId:
                tx.destinationAccountId === account.id ? fallback.id : tx.destinationAccountId,
              updatedAt: serverTimestamp(),
            }),
        });
      }
    }
    for (const loan of snapshot.loans) {
      if (loan.accountId === account.id) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'loans', loan.id), {
              accountId: fallback.id,
              updatedAt: serverTimestamp(),
            }),
        });
      }
    }
    for (const pay of snapshot.loanPayments) {
      if (pay.accountId === account.id) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'loanPayments', pay.id), {
              accountId: fallback.id,
              updatedAt: serverTimestamp(),
            }),
        });
      }
    }
    ops.push({
      apply: (batch) => batch.delete(userDoc(uid, 'accounts', account.id)),
    });

    await commitBatchedOps(ops, `users/${uid}/accounts/${account.id}`);
  },

  async saveCategory(
    uid: string,
    input: Omit<CategoryEntity, 'userId'>,
    isExisting: boolean,
  ): Promise<void> {
    const id = input.id.trim() ? sanitizeDocId(input.id, 'cat') : makeSafeDocId('cat');
    const clean = sanitizeCategoryForBlueprint({ ...input, id }, uid);
    const path = `users/${uid}/categories/${clean.id}`;
    const ref = userDoc(uid, 'categories', clean.id);
    try {
      if (isExisting) {
        await updateDoc(ref, {
          name: clean.name,
          colorHex: clean.colorHex,
          iconKey: clean.iconKey,
          type: clean.type,
          monthlyBudget: clean.monthlyBudget,
          defaultCategory: clean.defaultCategory,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  },

  async updateCategoryBudget(
    uid: string,
    categoryId: string,
    newBudget: number,
  ): Promise<void> {
    const safeId = sanitizeDocId(categoryId, 'cat');
    const path = `users/${uid}/categories/${safeId}`;
    try {
      await updateDoc(userDoc(uid, 'categories', safeId), {
        monthlyBudget: Math.max(0, Number.isFinite(newBudget) ? newBudget : 0),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteCategorySafely(
    uid: string,
    category: CategoryEntity,
    snapshot: LocalStoreSnapshot,
  ): Promise<void> {
    const matching = snapshot.categories.filter((c) => c.type === category.type);
    if (matching.length <= 1) {
      throw new Error('Debe existir al menos una categoría de este tipo.');
    }
    const fallback =
      matching.find((c) => c.id !== category.id && c.defaultCategory) ??
      matching.find((c) => c.id !== category.id)!;

    const ops: BatchOp[] = [];
    for (const tx of snapshot.transactions) {
      if (tx.categoryId === category.id) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'transactions', tx.id), {
              categoryId: fallback.id,
              updatedAt: serverTimestamp(),
            }),
        });
      }
    }
    for (const loan of snapshot.loans) {
      if (category.type === TransactionType.INCOME && loan.incomeCategoryId === category.id) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'loans', loan.id), {
              incomeCategoryId: fallback.id,
              updatedAt: serverTimestamp(),
            }),
        });
      } else if (
        category.type === TransactionType.EXPENSE &&
        loan.expenseCategoryId === category.id
      ) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'loans', loan.id), {
              expenseCategoryId: fallback.id,
              updatedAt: serverTimestamp(),
            }),
        });
      }
    }
    for (const pay of snapshot.loanPayments) {
      if (pay.categoryId === category.id) {
        ops.push({
          apply: (batch) =>
            batch.update(userDoc(uid, 'loanPayments', pay.id), {
              categoryId: fallback.id,
              updatedAt: serverTimestamp(),
            }),
        });
      }
    }
    ops.push({
      apply: (batch) => batch.delete(userDoc(uid, 'categories', category.id)),
    });

    await commitBatchedOps(ops, `users/${uid}/categories/${category.id}`);
  },

  async saveTransaction(
    uid: string,
    input: Omit<TransactionEntity, 'userId'>,
    isExisting: boolean,
  ): Promise<void> {
    const id = input.id.trim() ? sanitizeDocId(input.id, 'tx') : makeSafeDocId('tx');
    const clean = sanitizeTransactionForBlueprint({ ...input, id }, uid);
    const path = `users/${uid}/transactions/${clean.id}`;
    const ref = userDoc(uid, 'transactions', clean.id);
    try {
      if (isExisting) {
        await updateDoc(ref, {
          title: clean.title,
          amount: clean.amount,
          type: clean.type,
          categoryId: clean.categoryId,
          accountId: clean.accountId,
          destinationAccountId: clean.destinationAccountId,
          timestamp: clean.timestamp,
          notes: clean.notes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  },

  async deleteTransaction(uid: string, id: string): Promise<void> {
    const safeId = sanitizeDocId(id, 'tx');
    const path = `users/${uid}/transactions/${safeId}`;
    try {
      await deleteDoc(userDoc(uid, 'transactions', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveLoan(
    uid: string,
    snapshot: LocalStoreSnapshot,
    loan: Omit<LoanEntity, 'userId' | 'settled'>,
    recordAccountMovement: boolean,
  ): Promise<void> {
    const docId = loan.id.trim() ? sanitizeDocId(loan.id, 'loan') : makeSafeDocId('loan');
    const existingLoan = snapshot.loans.find((l) => l.id === docId);
    const accounts = snapshot.accounts;
    const categories = snapshot.categories;

    const safeAccountId =
      (loan.accountId && accounts.some((a) => a.id === loan.accountId)
        ? loan.accountId
        : accounts[0]?.id) ?? null;
    const isReceived = loan.direction === LoanDirection.RECEIVED;

    const safeIncomeCategoryId = isReceived
      ? (loan.incomeCategoryId &&
        categories.some(
          (c) => c.id === loan.incomeCategoryId && c.type === TransactionType.INCOME,
        )
          ? loan.incomeCategoryId
          : categories.find(
              (c) =>
                c.type === TransactionType.INCOME &&
                c.name.toLowerCase() === 'préstamo recibido',
            )?.id ??
            categories.find((c) => c.type === TransactionType.INCOME)?.id ??
            null)
      : null;

    const safeExpenseCategoryId = !isReceived
      ? (loan.expenseCategoryId &&
        categories.some(
          (c) => c.id === loan.expenseCategoryId && c.type === TransactionType.EXPENSE,
        )
          ? loan.expenseCategoryId
          : categories.find(
              (c) =>
                c.type === TransactionType.EXPENSE &&
                c.name.toLowerCase() === 'préstamo otorgado',
            )?.id ??
            categories.find((c) => c.type === TransactionType.EXPENSE)?.id ??
            null)
      : null;

    const existingPayments = snapshot.loanPayments.filter((p) => p.loanId === docId);
    const effectivePaid =
      existingPayments.length > 0
        ? Math.max(
            0,
            existingPayments.reduce((s, p) => s + p.amount, 0),
          )
        : Math.min(Math.max(0, loan.paidAmount), loan.principalAmount);

    const existingTxId =
      (loan.transactionId && loan.transactionId.trim()) ||
      (existingLoan?.transactionId && existingLoan.transactionId.trim()) ||
      null;

    const ops: BatchOp[] = [];
    let updatedTxId: string | null = null;

    if (recordAccountMovement && safeAccountId) {
      const txType = isReceived ? TransactionType.INCOME : TransactionType.EXPENSE;
      const txCategoryId = isReceived ? safeIncomeCategoryId : safeExpenseCategoryId;
      if (txCategoryId) {
        const txId = existingTxId ? sanitizeDocId(existingTxId, 'tx') : makeSafeDocId('tx');
        const txExists = snapshot.transactions.some((t) => t.id === txId);
        const txTitle = isReceived
          ? `Préstamo recibido: ${loan.personName.trim()}`
          : `Préstamo otorgado: ${loan.personName.trim()}`;
        const cleanTx = sanitizeTransactionForBlueprint(
          {
            id: txId,
            title: txTitle,
            amount: loan.principalAmount,
            type: txType,
            categoryId: txCategoryId,
            accountId: safeAccountId,
            destinationAccountId: null,
            timestamp: Math.max(0, loan.loanDate),
            notes: loan.notes,
          },
          uid,
        );
        ops.push({
          apply: (batch) => {
            const txRef = userDoc(uid, 'transactions', cleanTx.id);
            if (txExists) {
              batch.update(txRef, {
                title: cleanTx.title,
                amount: cleanTx.amount,
                type: cleanTx.type,
                categoryId: cleanTx.categoryId,
                accountId: cleanTx.accountId,
                destinationAccountId: cleanTx.destinationAccountId,
                timestamp: cleanTx.timestamp,
                notes: cleanTx.notes,
                updatedAt: serverTimestamp(),
              });
            } else {
              batch.set(txRef, {
                ...cleanTx,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          },
        });
        updatedTxId = cleanTx.id;
      } else {
        updatedTxId = existingTxId;
      }
    } else if (existingTxId && snapshot.transactions.some((t) => t.id === existingTxId)) {
      ops.push({
        apply: (batch) => batch.delete(userDoc(uid, 'transactions', existingTxId)),
      });
      updatedTxId = null;
    }

    const settled = effectivePaid >= loan.principalAmount - 0.005;
    const cleanLoan = sanitizeLoanForBlueprint(
      {
        ...loan,
        id: docId,
        paidAmount: effectivePaid,
        settled,
        accountId: safeAccountId,
        incomeCategoryId: safeIncomeCategoryId,
        expenseCategoryId: safeExpenseCategoryId,
        transactionId: updatedTxId,
      },
      uid,
    );

    ops.push({
      apply: (batch) => {
        const loanRef = userDoc(uid, 'loans', cleanLoan.id);
        if (existingLoan) {
          batch.update(loanRef, {
            personName: cleanLoan.personName,
            direction: cleanLoan.direction,
            principalAmount: cleanLoan.principalAmount,
            paidAmount: cleanLoan.paidAmount,
            loanDate: cleanLoan.loanDate,
            dueDate: cleanLoan.dueDate,
            notes: cleanLoan.notes,
            settled: cleanLoan.settled,
            accountId: cleanLoan.accountId,
            incomeCategoryId: cleanLoan.incomeCategoryId,
            expenseCategoryId: cleanLoan.expenseCategoryId,
            transactionId: cleanLoan.transactionId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(loanRef, {
            ...cleanLoan,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      },
    });

    await commitBatchedOps(ops, `users/${uid}/loans/${cleanLoan.id}`);
  },

  async saveLoanPayment(
    uid: string,
    snapshot: LocalStoreSnapshot,
    params: {
      loan: LoanEntity;
      paymentId: string;
      amount: number;
      timestamp: number;
      accountId: string | null;
      categoryId: string | null;
      note: string;
    },
  ): Promise<void> {
    const { loan, paymentId, amount, timestamp, accountId, categoryId, note } = params;
    if (amount <= 0) {
      throw new Error('El abono debe ser mayor a cero.');
    }

    const accounts = snapshot.accounts;
    const categories = snapshot.categories;
    const isReceivedLoan = loan.direction === LoanDirection.RECEIVED;
    const txType = isReceivedLoan ? TransactionType.EXPENSE : TransactionType.INCOME;

    const safeAccountId =
      (accountId && accounts.some((a) => a.id === accountId) ? accountId : null) ??
      (loan.accountId && accounts.some((a) => a.id === loan.accountId)
        ? loan.accountId
        : null) ??
      accounts[0]?.id ??
      null;

    const preferredLoanCatId = isReceivedLoan
      ? loan.expenseCategoryId
      : loan.incomeCategoryId;

    const safeCategoryId =
      (categoryId && categories.some((c) => c.id === categoryId && c.type === txType)
        ? categoryId
        : null) ??
      (preferredLoanCatId &&
      categories.some((c) => c.id === preferredLoanCatId && c.type === txType)
        ? preferredLoanCatId
        : null) ??
      categories.find(
        (c) => c.type === txType && c.name.toLowerCase() === 'pago de préstamos',
      )?.id ??
      categories.find(
        (c) => c.type === txType && c.name.toLowerCase().includes('préstamo'),
      )?.id ??
      categories.find((c) => c.type === txType)?.id ??
      null;

    const oldPayment = paymentId
      ? snapshot.loanPayments.find((p) => p.id === paymentId)
      : undefined;
    const finalPayId = paymentId.trim()
      ? sanitizeDocId(paymentId, 'pay')
      : makeSafeDocId('pay');

    const txTitle = isReceivedLoan
      ? `Pago préstamo: ${loan.personName}`
      : `Cobro préstamo: ${loan.personName}`;

    const ops: BatchOp[] = [];
    let linkedTxId: string | null = oldPayment?.transactionId ?? null;

    if (safeAccountId && safeCategoryId) {
      const txId =
        oldPayment?.transactionId && oldPayment.transactionId.trim()
          ? sanitizeDocId(oldPayment.transactionId, 'tx')
          : makeSafeDocId('tx');
      const txExists = snapshot.transactions.some((t) => t.id === txId);
      const cleanTx = sanitizeTransactionForBlueprint(
        {
          id: txId,
          title: txTitle,
          amount,
          type: txType,
          categoryId: safeCategoryId,
          accountId: safeAccountId,
          destinationAccountId: null,
          timestamp: Math.max(0, timestamp),
          notes: note,
        },
        uid,
      );
      ops.push({
        apply: (batch) => {
          const txRef = userDoc(uid, 'transactions', cleanTx.id);
          if (txExists) {
            batch.update(txRef, {
              title: cleanTx.title,
              amount: cleanTx.amount,
              type: cleanTx.type,
              categoryId: cleanTx.categoryId,
              accountId: cleanTx.accountId,
              destinationAccountId: cleanTx.destinationAccountId,
              timestamp: cleanTx.timestamp,
              notes: cleanTx.notes,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(txRef, {
              ...cleanTx,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        },
      });
      linkedTxId = cleanTx.id;
    }

    const cleanPayment = sanitizeLoanPaymentForBlueprint(
      {
        id: finalPayId,
        loanId: loan.id,
        amount,
        timestamp,
        note,
        accountId: safeAccountId,
        categoryId: safeCategoryId,
        transactionId: linkedTxId,
      },
      uid,
    );

    const otherPayments = snapshot.loanPayments.filter(
      (p) => p.loanId === loan.id && p.id !== cleanPayment.id,
    );
    const totalPaid =
      otherPayments.reduce((s, p) => s + p.amount, 0) + cleanPayment.amount;
    const newPaid = Math.min(loan.principalAmount, Math.max(0, totalPaid));
    const settled = newPaid >= loan.principalAmount - 0.005;

    ops.push({
      apply: (batch) => {
        const payRef = userDoc(uid, 'loanPayments', cleanPayment.id);
        if (oldPayment) {
          batch.update(payRef, {
            amount: cleanPayment.amount,
            timestamp: cleanPayment.timestamp,
            note: cleanPayment.note,
            accountId: cleanPayment.accountId,
            categoryId: cleanPayment.categoryId,
            transactionId: cleanPayment.transactionId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(payRef, {
            ...cleanPayment,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      },
    });

    ops.push({
      apply: (batch) =>
        batch.update(userDoc(uid, 'loans', loan.id), {
          paidAmount: newPaid,
          settled,
          updatedAt: serverTimestamp(),
        }),
    });

    await commitBatchedOps(ops, `users/${uid}/loanPayments/${cleanPayment.id}`);
  },

  async deleteLoanPayment(
    uid: string,
    snapshot: LocalStoreSnapshot,
    payment: LoanPaymentEntity,
  ): Promise<void> {
    const ops: BatchOp[] = [];
    if (
      payment.transactionId &&
      snapshot.transactions.some((t) => t.id === payment.transactionId)
    ) {
      ops.push({
        apply: (batch) => batch.delete(userDoc(uid, 'transactions', payment.transactionId!)),
      });
    }
    ops.push({
      apply: (batch) => batch.delete(userDoc(uid, 'loanPayments', payment.id)),
    });
    const loan = snapshot.loans.find((l) => l.id === payment.loanId);
    if (loan) {
      const remainingPayments = snapshot.loanPayments.filter(
        (p) => p.loanId === loan.id && p.id !== payment.id,
      );
      const newPaid =
        remainingPayments.length > 0
          ? Math.min(
              loan.principalAmount,
              remainingPayments.reduce((s, p) => s + p.amount, 0),
            )
          : Math.max(0, loan.paidAmount - payment.amount);
      ops.push({
        apply: (batch) =>
          batch.update(userDoc(uid, 'loans', loan.id), {
            paidAmount: newPaid,
            settled: newPaid >= loan.principalAmount - 0.005,
            updatedAt: serverTimestamp(),
          }),
      });
    }
    await commitBatchedOps(ops, `users/${uid}/loanPayments/${payment.id}`);
  },

  async toggleLoanSettled(
    uid: string,
    snapshot: LocalStoreSnapshot,
    loan: LoanEntity,
  ): Promise<void> {
    const nextSettled = !loan.settled;
    const nextPaid = nextSettled
      ? loan.principalAmount
      : (() => {
          const pays = snapshot.loanPayments.filter((p) => p.loanId === loan.id);
          if (pays.length > 0) {
            return Math.min(
              loan.principalAmount,
              pays.reduce((s, p) => s + p.amount, 0),
            );
          }
          return Math.min(loan.principalAmount, loan.paidAmount);
        })();

    const path = `users/${uid}/loans/${loan.id}`;
    try {
      await updateDoc(userDoc(uid, 'loans', loan.id), {
        settled: nextSettled,
        paidAmount: nextPaid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteLoan(
    uid: string,
    snapshot: LocalStoreSnapshot,
    loanId: string,
  ): Promise<void> {
    const loan = snapshot.loans.find((l) => l.id === loanId);
    const payments = snapshot.loanPayments.filter((p) => p.loanId === loanId);
    const txIds = new Set<string>();
    if (loan?.transactionId) txIds.add(loan.transactionId);
    for (const p of payments) {
      if (p.transactionId) txIds.add(p.transactionId);
    }

    const ops: BatchOp[] = [];
    for (const p of payments) {
      ops.push({
        apply: (batch) => batch.delete(userDoc(uid, 'loanPayments', p.id)),
      });
    }
    for (const txId of txIds) {
      if (snapshot.transactions.some((t) => t.id === txId)) {
        ops.push({
          apply: (batch) => batch.delete(userDoc(uid, 'transactions', txId)),
        });
      }
    }
    ops.push({
      apply: (batch) => batch.delete(userDoc(uid, 'loans', loanId)),
    });

    await commitBatchedOps(ops, `users/${uid}/loans/${loanId}`);
  },

  async saveSettings(
    uid: string,
    settings: UserSettingsEntity,
    existsInCloud: boolean,
  ): Promise<void> {
    const clean = sanitizeSettingsForBlueprint(settings, uid);
    const path = `users/${uid}/settings/${clean.id}`;
    const ref = userDoc(uid, 'settings', clean.id);
    try {
      if (existsInCloud) {
        await updateDoc(ref, {
          currencySymbol: clean.currencySymbol,
          themeMode: clean.themeMode,
          pcWebAppUrl: clean.pcWebAppUrl,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existsInCloud ? OperationType.UPDATE : OperationType.CREATE,
        path,
      );
    }
  },

  async restoreBackupToFirestore(
    uid: string,
    currentSnapshot: LocalStoreSnapshot,
    payload: SaldoBackupPayload,
  ): Promise<void> {
    const restored = LocalRepositoryOps.restoreFromBackup(currentSnapshot, payload);

    // 1. Delete existing collections safely (payments first, then rest)
    const deleteOps: BatchOp[] = [];
    for (const p of currentSnapshot.loanPayments) {
      deleteOps.push({ apply: (b) => b.delete(userDoc(uid, 'loanPayments', p.id)) });
    }
    for (const l of currentSnapshot.loans) {
      deleteOps.push({ apply: (b) => b.delete(userDoc(uid, 'loans', l.id)) });
    }
    for (const t of currentSnapshot.transactions) {
      deleteOps.push({ apply: (b) => b.delete(userDoc(uid, 'transactions', t.id)) });
    }
    for (const c of currentSnapshot.categories) {
      deleteOps.push({ apply: (b) => b.delete(userDoc(uid, 'categories', c.id)) });
    }
    for (const a of currentSnapshot.accounts) {
      deleteOps.push({ apply: (b) => b.delete(userDoc(uid, 'accounts', a.id)) });
    }
    await commitBatchedOps(deleteOps, `users/${uid}`);

    // 2. Write parent entities first (accounts, categories, transactions, loans)
    const parentOps: BatchOp[] = [];
    for (const a of restored.accounts) {
      const clean = sanitizeAccountForBlueprint(a, uid);
      parentOps.push({
        apply: (b) =>
          b.set(userDoc(uid, 'accounts', clean.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
      });
    }
    for (const c of restored.categories) {
      const clean = sanitizeCategoryForBlueprint(c, uid);
      parentOps.push({
        apply: (b) =>
          b.set(userDoc(uid, 'categories', clean.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
      });
    }
    for (const t of restored.transactions) {
      const clean = sanitizeTransactionForBlueprint(t, uid);
      parentOps.push({
        apply: (b) =>
          b.set(userDoc(uid, 'transactions', clean.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
      });
    }
    for (const l of restored.loans) {
      const clean = sanitizeLoanForBlueprint(l, uid);
      parentOps.push({
        apply: (b) =>
          b.set(userDoc(uid, 'loans', clean.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
      });
    }
    await commitBatchedOps(parentOps, `users/${uid}`);

    // 3. Write loanPayments after loans exist in Firestore
    const paymentOps: BatchOp[] = [];
    for (const p of restored.loanPayments) {
      const clean = sanitizeLoanPaymentForBlueprint(p, uid);
      paymentOps.push({
        apply: (b) =>
          b.set(userDoc(uid, 'loanPayments', clean.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
      });
    }
    await commitBatchedOps(paymentOps, `users/${uid}/loanPayments`);
  },
};
