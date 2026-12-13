import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import app from '../src/app.js';
import prisma from '../src/lib/prisma.js';

// This suite exercises transaction, analytics, and ownership behavior through
// the public API rather than calling service functions directly.
// The token and category ID are shared because later requests depend on this setup.
let userToken = '';
let categoryId = '';
let transactionId = '';

describe('Finance flow', () => {
  // Create an authenticated user and category before testing the finance endpoints.
  beforeAll(async () => {
    await prisma.transaction.deleteMany();
    await prisma.budget.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    const authRes = await request(app)
      .post('/api/auth/register')
      .send({ username: 'finance', password: 'secret123' });

    userToken = authRes.body.token;

    const categoryRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Groceries', type: 'EXPENSE' });

    categoryId = categoryRes.body.id;
  });

  afterAll(async () => {
    // Remove test records in dependency order, then close Prisma's database connection.
    await prisma.transaction.deleteMany();
    await prisma.budget.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('creates a transaction and returns pagination metadata', async () => {
    // Use the token from setup to create a record owned by the test user.
    const response = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        amount: 65.5,
        type: 'EXPENSE',
        categoryId,
        description: 'Weekly groceries',
        transactionDate: '2026-09-07',
      });

      it('rejects invalid transaction filters and caps page size', async () => {
        const invalidFilterResponse = await request(app)
          .get('/api/transactions?type=TRANSFER')
          .set('Authorization', `Bearer ${userToken}`);
        expect(invalidFilterResponse.status).toBe(400);
        expect(invalidFilterResponse.body.error.fields.type).toBeTruthy();

        const cappedPageResponse = await request(app)
          .get('/api/transactions?page=1&limit=1000')
          .set('Authorization', `Bearer ${userToken}`);
        expect(cappedPageResponse.status).toBe(200);
        expect(cappedPageResponse.body.pagination.limit).toBe(100);
      });

    expect(response.status).toBe(201);
    transactionId = response.body.id;

    const listResponse = await request(app)
      .get('/api/transactions?page=1&limit=10')
      .set('Authorization', `Bearer ${userToken}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.pagination.total).toBeGreaterThan(0);
    expect(Array.isArray(listResponse.body.data)).toBe(true);
  });

  it('filters transactions by type and category', async () => {
    const response = await request(app)
      .get(`/api/transactions?type=EXPENSE&categoryId=${categoryId}&page=1&limit=10`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.every((item) => item.type === 'EXPENSE')).toBe(true);
    expect(response.body.data.every((item) => item.categoryId === categoryId)).toBe(true);
  });

  it('supports sorting transactions by amount', async () => {
    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        amount: 90,
        type: 'EXPENSE',
        categoryId,
        description: 'Premium grocery run',
        transactionDate: '2026-09-09',
      });

    const response = await request(app)
      .get('/api/transactions?sortBy=amount&sortOrder=desc&page=1&limit=10')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(1);
    expect(Number(response.body.data[0].amount)).toBeGreaterThanOrEqual(Number(response.body.data[1].amount));
  });

  it('returns monthly analytics and budget status', async () => {
    // Analytics combine this user's transactions and budget through a single API request.
    await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ categoryId, month: 9, year: 2026, amount: 150 });

    const response = await request(app)
      .get('/api/analytics/monthly?year=2026&month=9')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(response.body.month).toBe(9);
    expect(typeof response.body.income).toBe('number');
    expect(typeof response.body.expenses).toBe('number');
    expect(Array.isArray(response.body.byCategory)).toBe(true);
    expect(Array.isArray(response.body.budgetStatus)).toBe(true);
  });

  it('prevents users from altering another user category', async () => {
    // A second token proves that authentication alone does not grant access to another user's data.
    const otherUser = await request(app)
      .post('/api/auth/register')
      .send({ username: 'finance2', password: 'secret123' });

    const otherCategory = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${otherUser.body.token}`)
      .send({ name: 'Rent', type: 'EXPENSE' });

    const response = await request(app)
      .patch(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${otherUser.body.token}`)
      .send({ categoryId: otherCategory.body.id });

    expect(response.status).toBe(403);
  });
});
