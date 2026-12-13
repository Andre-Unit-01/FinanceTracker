import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

// Replace database repositories with spies so these tests focus on validation
// and can confirm invalid requests stop before database access.
vi.mock('../src/repositories/transactionRepository.js', () => ({
  countTransactions: vi.fn(),
  findTransactions: vi.fn(),
  findTransactionById: vi.fn(),
  createTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}));

vi.mock('../src/repositories/categoryRepository.js', () => ({
  findCategoryById: vi.fn(),
}));

vi.mock('../src/repositories/userRepository.js', () => ({
  findUserByUsername: vi.fn(),
  createUser: vi.fn(),
  findUserProfileById: vi.fn(),
}));

import { createTransaction, listTransactions } from '../src/services/transactionService.js';
import { registerUser } from '../src/services/authService.js';
import { findCategoryById } from '../src/repositories/categoryRepository.js';
import { countTransactions, findTransactions } from '../src/repositories/transactionRepository.js';

describe('API input validation', () => {
  // Reset spy call history so one test cannot affect another.
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects invalid registration data before repository access', async () => {
    await expect(registerUser({ username: 123, password: 'short' })).rejects.toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  });

  it('rejects invalid transaction amounts and dates before database access', async () => {
    await expect(createTransaction('user-1', {
      amount: Infinity,
      type: 'EXPENSE',
      categoryId: 'category-1',
      description: 'Invalid amount',
      transactionDate: '2026-09-07',
    })).rejects.toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });

    await expect(createTransaction('user-1', {
      amount: 10,
      type: 'EXPENSE',
      categoryId: 'category-1',
      description: 'Invalid date',
      transactionDate: 'not-a-date',
    })).rejects.toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });

    expect(findCategoryById).not.toHaveBeenCalled();
  });

  it('rejects invalid filters before querying transactions', async () => {
    await expect(listTransactions('user-1', { type: 'TRANSFER' })).rejects.toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
    expect(countTransactions).not.toHaveBeenCalled();
    expect(findTransactions).not.toHaveBeenCalled();
  });

  it('rate limits repeated authentication attempts', async () => {
    // The first ten attempts reach validation; the next request is blocked by auth middleware.
    const responses = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      responses.push(await request(app)
        .post('/api/auth/register')
        .send({ username: '', password: 'password123' }));
    }

    expect(responses.slice(0, 10).every((response) => response.status === 400)).toBe(true);
    expect(responses[10].status).toBe(429);
    expect(responses[10].body.error.code).toBe('RATE_LIMITED');
  });
});
