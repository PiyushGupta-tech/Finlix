import { Router } from 'express';
import { MarketDataController } from '../controllers';
import { marketDataSchemas } from '../schemas';
import { joiValidation } from '../middleware';
import { auth } from '../middleware';

const router = Router();

// Apply authentication middleware to all routes
router.use(auth);

// Market data routes
router.get(
  '/',
  joiValidation(marketDataSchemas.getMarketData, 'query'),
  MarketDataController.getMarketData
);

router.get(
  '/symbol/:symbol/:exchange?',
  joiValidation(marketDataSchemas.symbol, 'params'),
  MarketDataController.getMarketDataBySymbol
);

router.post(
  '/symbol/:symbol/:exchange?/update',
  joiValidation(marketDataSchemas.symbol, 'params'),
  MarketDataController.updateMarketDataFromAPI
);

router.post(
  '/bulk-update',
  joiValidation(marketDataSchemas.bulkUpdate, 'body'),
  MarketDataController.updateBulkMarketDataFromAPI
);

router.get(
  '/search',
  joiValidation(marketDataSchemas.searchSymbols, 'query'),
  MarketDataController.searchSymbols
);

router.get(
  '/historical/:symbol/:exchange?',
  joiValidation(marketDataSchemas.symbol, 'params'),
  joiValidation(marketDataSchemas.historicalData, 'query'),
  MarketDataController.getHistoricalData
);

router.get(
  '/status',
  MarketDataController.getMarketStatus
);

router.get(
  '/top-gainers',
  joiValidation(marketDataSchemas.limit, 'query'),
  MarketDataController.getTopGainers
);

router.get(
  '/top-losers',
  joiValidation(marketDataSchemas.limit, 'query'),
  MarketDataController.getTopLosers
);

router.get(
  '/most-active',
  joiValidation(marketDataSchemas.limit, 'query'),
  MarketDataController.getMostActive
);

router.get(
  '/exchange/:exchange',
  joiValidation(marketDataSchemas.symbol, 'params'),
  MarketDataController.getMarketDataByExchange
);

router.get(
  '/sector/:sector',
  MarketDataController.getMarketDataBySector
);

router.get(
  '/industry/:industry',
  MarketDataController.getMarketDataByIndustry
);

router.get(
  '/statistics',
  MarketDataController.getMarketStatistics
);

router.get(
  '/active',
  MarketDataController.getActiveMarketData
);

export { router as marketDataRoutes };
