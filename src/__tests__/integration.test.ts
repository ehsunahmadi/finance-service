// src/__tests__/integration.test.ts
import axios from 'axios';
import 'dotenv/config'; // Load environment variables
import { describe, expect, it } from 'vitest';
import { mapBrsSymbolToStockDetails } from '../parsers.js';

const API_KEY = process.env.BRS_API_KEY;
const API_BASE_URL = 'https://BrsApi.ir/Api/Tsetmc/AllSymbols.php';
const TARGET_SYMBOL_ID = 'IRO1SIPA0001'; // SAIPA
const HARDCODED_USD_RATE = 585000;

// This entire test suite will be skipped unless the BRS_API_KEY is present.
// This prevents it from running in CI environments without a key.
describe.skipIf(!API_KEY)('Live API Integration Test', () => {
  let rawStockObject: Record<string, any> | undefined;

  // Fetch the data once before any tests run
  it('Step 1: Should successfully fetch data from the live BrsApi.ir', async () => {
    console.log('--- DIAGNOSTIC: Fetching live data... ---');
    
    const response = await axios.get<Record<string, Record<string, any>>>(API_BASE_URL, {
      params: { key: API_KEY, type: 1 },
      headers: { "User-Agent": "Mozilla/5.0" },
      timeout: 20000, // Increase timeout to 20 seconds for the live API
    });
    
    expect(response.status).toBe(200);
    expect(response.data).toBeTypeOf('object');

    const allSymbols = Object.values(response.data);
    rawStockObject = allSymbols.find(s => s.isin === TARGET_SYMBOL_ID);

    expect(rawStockObject).toBeDefined();
    console.log('--- RAW DATA FOR SAIPA (from live API) ---');
    console.log(rawStockObject);
  });
  
  it('Step 2: The raw data should contain a valid P/E ratio', () => {
    // This depends on the previous test having run successfully.
    expect(rawStockObject).toBeDefined();
    // Vitest's `!` non-null assertion operator tells TypeScript we're sure it's defined here.
    const pe = parseFloat(rawStockObject!.pe);
    expect(pe).toBeTypeOf('number');
    expect(pe).not.toBe(0); // The critical check!
    console.log(`--- DIAGNOSTIC: Found raw P/E ratio: ${pe} ---`);
  });

  it('Step 3: Parser should correctly process data as IRR', () => {
    expect(rawStockObject).toBeDefined();
    const parsedAsIRR = mapBrsSymbolToStockDetails(rawStockObject!, 1);
    
    console.log('--- PARSED AS IRR (rate: 1) ---');
    console.log(parsedAsIRR);
    
    expect(parsedAsIRR.pe).toBeGreaterThan(0);
    expect(parsedAsIRR.closingPrice).toBeGreaterThan(100); // Should be a large Rial value
    expect(parsedAsIRR.closingPrice).toEqual(parseFloat(rawStockObject!.pc));
  });

  it('Step 4: Parser should correctly process data as USD', () => {
    expect(rawStockObject).toBeDefined();
    const parsedAsUSD = mapBrsSymbolToStockDetails(rawStockObject!, HARDCODED_USD_RATE);
    
    console.log(`--- PARSED AS USD (rate: ${HARDCODED_USD_RATE}) ---`);
    console.log(parsedAsUSD);

    // The P/E ratio should be IDENTICAL in both versions
    expect(parsedAsUSD.pe).toBeGreaterThan(0);
    expect(parsedAsUSD.pe).toEqual(parseFloat(rawStockObject!.pe));
    
    // The closing price should be a very small number
    expect(parsedAsUSD.closingPrice).toBeLessThan(1);
    expect(parsedAsUSD.closingPrice).toBeCloseTo(parseFloat(rawStockObject!.pc) / HARDCODED_USD_RATE);
  });
});