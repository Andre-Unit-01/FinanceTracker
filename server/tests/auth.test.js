import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import app from '../src/app.js';
import prisma from '../src/lib/prisma.js';

// These integration tests send real HTTP requests through Express and use the
// database, so they verify the complete auth route -> service -> repository flow.
describe('Auth API', () => {
  // These integration tests share a database, so start and finish with a clean user table.
  beforeAll(async () => {
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('rejects invalid registration input', async () => {
    // Send a real HTTP request so the test covers routing, validation, and error responses.
    const response = await request(app)
      .post('/api/auth/register')
      .send({ username: '', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.fields.username).toBeTruthy();
  });

  it('registers a user', async () => {
    // A successful registration returns a safe user profile and an authentication token.
    const response = await request(app)
      .post('/api/auth/register')
      .send({ username: 'user1', password: 'secret123' });

    expect(response.status).toBe(201);
    expect(response.body.user.username).toBe('user1');
  });

  it('rejects duplicate usernames', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ username: 'user1', password: 'secret123' });

    expect(response.status).toBe(409);
  });

  it('logs in a valid user', async () => {
    // The returned token can authenticate later requests to protected endpoints.
    const response = await request(app)
      .post('/api/auth/login')
      .send({ username: 'user1', password: 'secret123' });

    expect(response.status).toBe(200);
    expect(response.body.user.username).toBe('user1');
    expect(response.body.token).toBeTruthy();
  });

  it('rejects invalid password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ username: 'user1', password: 'wrongpass' });

    expect(response.status).toBe(401);
  });

  it('rejects protected route without token', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
  });
});
