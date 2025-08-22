// src/index.ts

// STEP 1: Import and configure dotenv AT THE VERY TOP.
import 'dotenv/config';

import Fastify, { type FastifyInstance } from 'fastify';
import * as realApi from './services/brs.api.js';
import * as mockApi from './services/mock.api.js';

const toError = (e: unknown): Error => {
	if (e instanceof Error) return e;
	return new Error(String(e));
};

export function buildServer(): FastifyInstance {
	// The logic here remains the same. It will now correctly read the value
	// loaded from the .env file by the import statement at the top.
	const api = process.env.USE_MOCK_API === 'true' ? mockApi : realApi;

	const server = Fastify({
		logger:
			process.env.NODE_ENV !== 'test'
				? { transport: { target: 'pino-pretty' } }
				: false,
	});

	server.get('/', async () => ({
		status: 'online',
		message: `Iran Finance API is running in ${process.env.USE_MOCK_API === 'true' ? 'MOCK' : 'LIVE'} mode.`,
	}));

	// ... the rest of your server routes remain unchanged ...
	server.get('/stocks', async (request, reply) => {
		try {
			const { currency = 'USD' } = request.query as { currency?: string };

			const stocks = await api.fetchAllStocks(currency);
			return stocks;
		} catch (e) {
			const error = toError(e);
			server.log.error(error, 'Error fetching all stocks');
			reply.code(500).send({ error: 'Failed to fetch data.' });
		}
	});

	server.get<{ Params: { symbolId: string } }>(
		'/stocks/:symbolId',
		async (request, reply) => {
			const { symbolId } = request.params;
			try {
				const { currency = 'USD' } = request.query as { currency?: string };

				const stockDetails = await api.fetchStockDetails(symbolId, currency);
				if (!stockDetails) {
					reply
						.code(404)
						.send({ error: 'Stock data could not be parsed or is invalid.' });
					return;
				}
				return stockDetails;
			} catch (e) {
				const error = toError(e);
				server.log.error(error, `Error fetching details for ${symbolId}`);
				reply
					.code(500)
					.send({ error: `Failed to fetch data for symbol ${symbolId}.` });
			}
		}
	);

	return server;
}

async function start() {
	const server = buildServer();
	try {
		await server.listen({ port: 3000 });
		// This console.log will now reflect the value from your .env file
		console.log(
			`Server running in ${process.env.USE_MOCK_API === 'true' ? 'MOCK' : 'LIVE'} mode.`
		);
	} catch (e) {
		const error = toError(e);
		server.log.error(error, 'Server failed to start');
		process.exit(1);
	}
}

if (process.env.NODE_ENV !== 'test') {
	start();
}
