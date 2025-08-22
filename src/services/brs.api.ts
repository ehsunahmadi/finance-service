// src/services/brs.api.ts
import axios from 'axios';
import { mapBrsSymbolToStockDetails } from '../parsers.js';
import type { ApiResponse } from '../types.js';

type BrsApiResponse = Record<string, Record<string, any>>;
type CurrencyRatesResponse = Record<string, number>;

const API_BASE_URL = 'https://BrsApi.ir/Api/Tsetmc/AllSymbols.php';
const API_KEY = process.env.BRS_API_KEY;

const CURRENCY_SERVICE_URL = process.env.CURRENCY_SERVICE_URL;
const CURRENCY_SERVICE_API_KEY = process.env.CURRENCY_SERVICE_API_KEY;

const requiredHeaders = {
	'User-Agent':
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
};

/**
 * Fetches the latest USD/IRR rate from our dedicated currency service.
 */
async function getLiveUsdRate(): Promise<number | null> {
	if (!CURRENCY_SERVICE_URL || !CURRENCY_SERVICE_API_KEY) {
		console.warn('Currency service is not configured. Cannot fetch live rate.');
		return null;
	}
	try {
		// --- THE DEFINITIVE FIX IS HERE ---
		// The endpoint is /rates, not /latest. This was the bug.
		const response = await axios.get<CurrencyRatesResponse>(
			`${CURRENCY_SERVICE_URL}/rates`,
			{
				headers: { 'x-api-key': CURRENCY_SERVICE_API_KEY },
				timeout: 2000,
			}
		);
		console.log('RRRRRR', response.data);
		// ---------------------------------
		return response.data.USD || null;
	} catch (error) {
		console.error(
			'CRITICAL: Failed to fetch USD rate from currency service.',
			error
		);
		return null;
	}
}

/**
 * Fetches all data and packages it, converting to the target currency if requested.
 */
async function fetchAndPackageData(
	targetCurrency: string
): Promise<ApiResponse> {
	if (!API_KEY) throw new Error('BRS_API_KEY is not defined.');

	const [brsResponse, liveUsdRate] = await Promise.all([
		axios.get<BrsApiResponse>(API_BASE_URL, {
			params: { key: API_KEY, type: 1 },
			headers: requiredHeaders,
			timeout: 10000,
		}),
		getLiveUsdRate(),
	]);

	console.log('--- DIAGNOSTIC: Fetched live USD rate:', liveUsdRate, '---');

	// Convert the raw response object into an array for easier processing

	const symbolsArray = Object.values(brsResponse.data);
	const isUsdRequested = targetCurrency.toUpperCase() === 'USD';
	const canConvertToUsd = isUsdRequested && liveUsdRate !== null;
	const conversionRate = canConvertToUsd ? liveUsdRate : 1;

	const stocksInTargetCurrency = symbolsArray.map((rawSymbol) =>
		mapBrsSymbolToStockDetails(rawSymbol, conversionRate)
	);

	return {
		meta: {
			timestamp: new Date().toISOString(),
			baseCurrency: canConvertToUsd ? 'USD' : 'IRR',
			exchangeRate: liveUsdRate ?? 0,
			rateSource: liveUsdRate ? 'live' : 'unavailable',
		},
		data: stocksInTargetCurrency,
	};
}

// --- Public Functions (No changes needed here) ---

export async function fetchAllStocks(currency: string): Promise<ApiResponse> {
	return fetchAndPackageData(currency);
}

export async function fetchStockDetails(
	symbolId: string,
	currency: string
): Promise<ApiResponse> {
	const response = await fetchAndPackageData(currency);
	const foundStock = response.data.find((stock) => stock.symbolId === symbolId);

	return {
		...response,
		data: foundStock ? [foundStock] : [],
	};
}
