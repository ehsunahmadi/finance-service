// src/types.ts

// The simplified metadata block
export interface ApiMeta {
	timestamp: string;
	baseCurrency: 'USD' | 'IRR'; // The currency of the values in the `data` block
	exchangeRate: number; // The IRR per USD rate, always provided for context
	rateSource: 'live' | 'mock' | 'unavailable'; // Indicates the source of the exchange rate
}

// The standard structure for all successful API responses
export interface ApiResponse {
	meta: ApiMeta;
	data: StockDetails[];
}

// StockDetails remains the same, with values in USD
export interface StockDetails {
	time: string;
	symbolEn: string;
	nameEn: string;
	symbolId: string;
	id: string;
	groupName: string;
	marketValue: number;
	eps: number;
	pe: number;
	priceMin: number;
	priceMax: number;
	priceYesterday: number;
	priceFirst: number;
	lastTradePrice: number;
	closingPrice: number;
	tradeCount: number;
	volume: number;
	value: number;
	lastTradeChange: number;
	lastTradePercent: number;
	closingPriceChange: number;
	closingPricePercent: number;
	buyIndividualCount: number;
	buyCorporateCount: number;
	sellIndividualCount: number;
	sellCorporateCount: number;
	buyIndividualVolume: number;
	buyCorporateVolume: number;
	sellIndividualVolume: number;
	sellCorporateVolume: number;
	orderBook: {
		buyRows: { count: number; volume: number; price: number }[];
		sellRows: { count: number; volume: number; price: number }[];
	};
}
