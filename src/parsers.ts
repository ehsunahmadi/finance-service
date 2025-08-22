// src/parsers.ts

import type { StockDetails } from './types.js';

type BrsApiSymbol = Record<string, any>;

/**
 * Maps a single raw symbol object from the BrsApi.ir to our clean StockDetails type,
 * CONVERTING currency values based on the provided rate.
 * @param symbol The raw object from the API, with values in IRR.
 * @param conversionRate The rate to divide by (e.g., 585000 for USD, or 1 for IRR).
 * @returns A structured StockDetails object.
 */
export function mapBrsSymbolToStockDetails(
	symbol: BrsApiSymbol,
	conversionRate: number
): StockDetails {
	const rate = conversionRate > 0 ? conversionRate : 1;

	const parseFloatSafe = (val: any) => Number.parseFloat(val) || 0;
	const parseIntSafe = (val: any) => Number.parseInt(val, 10) || 0;

	// --- THE FIX IS HERE: We separate what gets converted from what doesn't. ---

	// Values that are NOT currency and should NEVER be converted
	const peRatio = parseFloatSafe(symbol.pe);
	const tradeCount = parseIntSafe(symbol.tno);
	const volume = parseIntSafe(symbol.tvol);
	const lastTradePercent = parseFloatSafe(symbol.plp);
	const closingPricePercent = parseFloatSafe(symbol.pcp);

	return {
		time: symbol.time || '',
		symbolEn: symbol.l18 || '',
		nameEn: symbol.l30 || '',
		symbolId: symbol.isin || '',
		id: symbol.id || '',
		groupName: symbol.cs || '',

		// Non-currency values are assigned directly
		pe: peRatio,
		tradeCount: tradeCount,
		volume: volume,
		lastTradePercent: lastTradePercent,
		closingPricePercent: closingPricePercent,

		// ALL other currency-related values ARE converted
		marketValue: parseFloatSafe(symbol.mv) / rate,
		eps: parseFloatSafe(symbol.eps) / rate,
		priceMin: parseFloatSafe(symbol.tmin) / rate,
		priceMax: parseFloatSafe(symbol.tmax) / rate,
		priceYesterday: parseFloatSafe(symbol.py) / rate,
		priceFirst: parseFloatSafe(symbol.pf) / rate,
		lastTradePrice: parseFloatSafe(symbol.pl) / rate,
		closingPrice: parseFloatSafe(symbol.pc) / rate,
		value: parseFloatSafe(symbol.tval) / rate,
		lastTradeChange: parseFloatSafe(symbol.plc) / rate,
		closingPriceChange: parseFloatSafe(symbol.pcc) / rate,

		// Other fields (counts and volumes are not currency)
		buyIndividualCount: parseIntSafe(symbol.Buy_CountI),
		buyCorporateCount: parseIntSafe(symbol.Buy_CountN),
		sellIndividualCount: parseIntSafe(symbol.Sell_CountI),
		sellCorporateCount: parseIntSafe(symbol.Sell_CountN),
		buyIndividualVolume: parseIntSafe(symbol.Buy_I_Volume),
		buyCorporateVolume: parseIntSafe(symbol.Buy_N_Volume),
		sellIndividualVolume: parseIntSafe(symbol.Sell_I_Volume),
		sellCorporateVolume: parseIntSafe(symbol.Sell_N_Volume),

		orderBook: {
			buyRows: [
				{
					count: parseIntSafe(symbol.zd1),
					volume: parseIntSafe(symbol.qd1),
					price: parseFloatSafe(symbol.pd1) / rate,
				},
			],
			sellRows: [
				{
					count: parseIntSafe(symbol.zo1),
					volume: parseIntSafe(symbol.qo1),
					price: parseFloatSafe(symbol.po1) / rate,
				},
			],
		},
	};
}
