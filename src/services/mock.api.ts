// We import the one true parser to ensure consistency
import { mapBrsSymbolToStockDetails } from '../parsers.js';
// src/services/mock.api.ts
import type { ApiResponse } from '../types.js';

const MOCK_USD_RATE = 585000;

// This mock data represents the raw data from the source API (in IRR)
const MOCK_RIAL_DATA = [
	{
		l18: 'SAIPA',
		l30: 'SAIPA Co',
		isin: 'IRO1SIPA0001',
		pc: 5090,
		py: 5100,
		pe: 12.5,
		tno: 2500,
		tvol: 3.5e7,
		mv: 1.83e14 /*...other real rial values...*/,
	},
	{
		l18: 'IKCO',
		l30: 'Iran Khodro',
		isin: 'IRO1IKCO0001',
		pc: 4930,
		py: 4900,
		pe: 8.2,
		tno: 4000,
		tvol: 5.2e7,
		mv: 2.5e14 /*...other real rial values...*/,
	},
];

function getMockResponse(targetCurrency: string): ApiResponse {
	const isUsdRequested = targetCurrency.toUpperCase() === 'USD';
	const conversionRate = isUsdRequested ? MOCK_USD_RATE : 1;

	// We use the exact same parser as the real service
	const stocksInTargetCurrency = MOCK_RIAL_DATA.map((symbol) =>
		mapBrsSymbolToStockDetails(symbol, conversionRate)
	);

	return {
		meta: {
			timestamp: new Date().toISOString(),
			baseCurrency: isUsdRequested ? 'USD' : 'IRR',
			exchangeRate: MOCK_USD_RATE,
			rateSource: 'mock',
		},
		data: stocksInTargetCurrency,
	};
}

export async function fetchAllStocks(currency: string): Promise<ApiResponse> {
	console.log(`---> MOCK: Returning mock response for currency: ${currency}`);
	return Promise.resolve(getMockResponse(currency));
}

export async function fetchStockDetails(
	symbolId: string,
	currency: string
): Promise<ApiResponse> {
	console.log(
		`---> MOCK: Returning mock response for symbol: ${symbolId} in ${currency}`
	);
	const response = getMockResponse(currency);
	response.data = response.data.filter((stock) => stock.symbolId === symbolId);
	return Promise.resolve(response);
}
