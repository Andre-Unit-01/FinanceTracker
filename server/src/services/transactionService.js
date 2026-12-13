/*
 * Transaction business logic.
 *
 * This service receives form data from the controller, validates financial
 * fields and ownership, builds database filters for paging/sorting, and uses
 * the transaction repository for persistence. Decimal values are converted to
 * regular numbers before the API sends them to the browser.
 */
import AppError from "../utils/AppError.js";
import {
  countTransactions,
  findTransactions,
  findTransactionById,
  createTransaction as saveTransaction,
  updateTransaction as saveTransactionChanges,
  deleteTransaction as removeTransaction,
} from "../repositories/transactionRepository.js";
import { findCategoryById } from "../repositories/categoryRepository.js";

const normalizeWhere = (userId, filters = {}) => {
  // Start every query with the authenticated user. This prevents a caller
  // from using filters to read another user's transactions.
  const where = {
    userId,
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
  };

  if (filters.startDate || filters.endDate) {
    where.transactionDate = {};
    if (filters.startDate)
      where.transactionDate.gte = new Date(filters.startDate);
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      where.transactionDate.lte = end;
    }
  }

  return where;
};

export const listTransactions = async (
  userId,
  filters = {},
  page = 1,
  limit = 20,
) => {
  const requestedPage = Number(page);
  const requestedLimit = Number(limit);
  const safePage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const safeLimit = Math.min(
    Number.isSafeInteger(requestedLimit) && requestedLimit > 0
      ? requestedLimit
      : 20,
    100,
  );
  if (filters.type && !["INCOME", "EXPENSE"].includes(filters.type)) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      type: "Type must be INCOME or EXPENSE",
    });
  }
  if (
    filters.startDate &&
    (typeof filters.startDate !== "string" ||
      Number.isNaN(Date.parse(filters.startDate)))
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      startDate: "Start date must be a valid date",
    });
  }
  if (
    filters.endDate &&
    (typeof filters.endDate !== "string" ||
      Number.isNaN(Date.parse(filters.endDate)))
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      endDate: "End date must be a valid date",
    });
  }
  if (
    filters.startDate &&
    filters.endDate &&
    new Date(filters.startDate) > new Date(filters.endDate)
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      dateRange: "Start date must be before end date",
    });
  }
  const where = normalizeWhere(userId, filters);
  const sortBy = [
    "transactionDate",
    "amount",
    "description",
    "createdAt",
  ].includes(filters.sortBy)
    ? filters.sortBy
    : "transactionDate";
  const sortOrder = filters.sortOrder === "asc" ? "asc" : "desc";

  // Count and fetch the current page together. Promise.all allows both
  // independent database operations to run before the response is built.
  const [total, data] = await Promise.all([
    countTransactions(where),
    findTransactions({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    }),
  ]);

  return {
    data: data.map((transaction) => ({
      ...transaction,
      amount: Number(transaction.amount),
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
};

export const getTransactionById = async (userId, id) => {
  const transaction = await findTransactionById(id);

  if (!transaction) {
    throw new AppError(404, "NOT_FOUND", "Transaction not found");
  }

  if (transaction.userId !== userId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "You do not have access to this transaction",
    );
  }

  return { ...transaction, amount: Number(transaction.amount) };
};

export const createTransaction = async (userId, input = {}) => {
  const payload =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const { amount, type, categoryId, description, transactionDate } = payload;

  if (
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    Number(amount) > 9999999999.99
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      amount: "Amount must be greater than zero",
    });
  }

  if (!["INCOME", "EXPENSE"].includes(type)) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      type: "Type must be INCOME or EXPENSE",
    });
  }

  if (!categoryId) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      categoryId: "Category is required",
    });
  }

  if (typeof description !== "string" || !description.trim()) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      description: "Description is required",
    });
  }

  if (
    typeof transactionDate !== "string" ||
    Number.isNaN(Date.parse(transactionDate))
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      transactionDate: "Transaction date is required",
    });
  }

  // Categories are shared references for transactions, so verify ownership
  // before allowing this user's transaction to point at one.
  const category = await findCategoryById(categoryId);
  if (!category || category.userId !== userId) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      categoryId: "Category does not belong to this user",
    });
  }

  const entry = await saveTransaction({
    userId,
    categoryId,
    amount,
    type,
    description: description.trim(),
    transactionDate: new Date(transactionDate),
  });

  return { ...entry, amount: Number(entry.amount) };
};

export const updateTransaction = async (userId, id, input = {}) => {
  // Ownership is confirmed before validating or applying optional edit fields.
  const existing = await findTransactionById(id);
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Transaction not found");
  }

  if (existing.userId !== userId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "You do not have access to this transaction",
    );
  }

  const payload =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};

  if (
    payload.amount !== undefined &&
    (!Number.isFinite(Number(payload.amount)) ||
      Number(payload.amount) <= 0 ||
      Number(payload.amount) > 9999999999.99)
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      amount: "Amount must be greater than zero",
    });
  }
  if (
    payload.type !== undefined &&
    !["INCOME", "EXPENSE"].includes(payload.type)
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      type: "Type must be INCOME or EXPENSE",
    });
  }
  if (
    payload.description !== undefined &&
    (typeof payload.description !== "string" || !payload.description.trim())
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      description: "Description is required",
    });
  }
  if (
    payload.transactionDate !== undefined &&
    (typeof payload.transactionDate !== "string" ||
      Number.isNaN(Date.parse(payload.transactionDate)))
  ) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
      transactionDate: "Transaction date must be valid",
    });
  }

  if (payload.categoryId) {
    const category = await findCategoryById(payload.categoryId);
    if (!category || category.userId !== userId) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid request", {
        categoryId: "Category does not belong to this user",
      });
    }
  }

  // Only fields supplied by the edit form are changed. Unsent fields keep
  // their existing database values.
  const updated = await saveTransactionChanges(id, {
    ...(payload.amount !== undefined ? { amount: payload.amount } : {}),
    ...(payload.type ? { type: payload.type } : {}),
    ...(payload.categoryId ? { categoryId: payload.categoryId } : {}),
    ...(payload.description !== undefined
      ? { description: payload.description.trim() }
      : {}),
    ...(payload.transactionDate
      ? { transactionDate: new Date(payload.transactionDate) }
      : {}),
  });

  return { ...updated, amount: Number(updated.amount) };
};

export const deleteTransaction = async (userId, id) => {
  // Read, ownership check, and delete are separate service steps; the ID from
  // the URL is never enough to authorize deleting another user's record.
  const existing = await findTransactionById(id);
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Transaction not found");
  }

  if (existing.userId !== userId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "You do not have access to this transaction",
    );
  }

  await removeTransaction(id);
  return { success: true };
};
