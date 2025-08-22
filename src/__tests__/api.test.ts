// src/__tests__/api.test.ts
import type { FastifyInstance } from 'fastify';
import supertest from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildServer } from '../index.js';
import type { ApiResponse } from '../types.js'; // Import our new main response type

// Set the environment variable BEFORE the server is built.
process.env.USE_MOCK_API = 'true';

let server: FastifyInstance;

beforeAll(async () => {
  server = buildServer();
  await server.ready();
});

afterAll(async () => {
  await server.close();
});

describe('Iran Finance API (in Mock Mode)', () => {
  it('GET / should return a 200 OK status message indicating mock mode', async () => {
    const response = await supertest(server.server).get('/');
    expect(response.status).toBe(200);
    expect(response.body.message).toContain('MOCK mode');
  });

  it('GET /stocks should return the correct ApiResponse structure', async () => {
    const response = await supertest(server.server).get('/stocks');
    const body: ApiResponse = response.body;

    // 1. Check the overall structure
    expect(response.status).toBe(200);
    expect(body).toHaveProperty('meta');
    expect(body).toHaveProperty('data');

    // 2. Check the meta block
    expect(body.meta.baseCurrency).toBe('USD');
    expect(body.meta.rateSource).toBe('mock');
    expect(body.meta.exchangeRate).toBeGreaterThan(1000); // Check for a realistic mock rate

    // 3. Check the data block
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    // 4. Verify a price has been converted to USD
    const saipaStock = body.data.find(s => s.symbolEn === 'SAIPA');
    expect(saipaStock).toBeDefined();
    // 5090 (Rial Price) / 585000 (Mock Rate) should be a very small number
    expect(saipaStock?.closingPrice).toBeLessThan(1);
    expect(saipaStock?.closingPrice).toBeCloseTo(5090 / 585000);
  });

  it('GET /stocks/:symbolId should return a filtered ApiResponse', async () => {
    const response = await supertest(server.server).get('/stocks/IRO1SIPA0001');
    const body: ApiResponse = response.body;

    expect(response.status).toBe(200);
    expect(body.meta).toBeDefined();
    expect(body.data).toBeDefined();
    // The data array should now contain exactly one item
    expect(body.data.length).toBe(1);
    expect(body.data[0]?.symbolEn).toBe('SAIPA');
  });

  it('GET /stocks/:symbolId should return an empty data array for an invalid symbol', async () => {
    const response = await supertest(server.server).get('/stocks/INVALID_SYMBOL_123');
    const body: ApiResponse = response.body;
    
    expect(response.status).toBe(200); // The request is successful
    expect(body.meta).toBeDefined();
    expect(body.data).toBeDefined();
    expect(body.data.length).toBe(0); // The data array is empty
  });
});