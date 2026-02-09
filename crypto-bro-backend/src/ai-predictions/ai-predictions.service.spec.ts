import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import getCoinGeckoService from '../CoinGecko/CoinGeckoService';
import getTwitterIoService from '../TwitterIo/TwitterIoService';
import { AiPredictionsService } from './ai-predictions.service';
import { AiPrediction } from './entities/ai-prediction.entity';

// Mock the 'ai' library
jest.mock('ai', () => ({
  generateObject: jest.fn(),
}));

// Mock the @ai-sdk/openai
jest.mock('@ai-sdk/openai', () => ({
  createOpenAI: jest.fn(() => jest.fn()),
}));

// Mock CoinGecko and Twitter services
jest.mock('../CoinGecko/CoinGeckoService');
jest.mock('../TwitterIo/TwitterIoService');

import { generateObject } from 'ai';

const mockGenerateObject = generateObject as jest.MockedFunction<
  typeof generateObject
>;
const mockGetCoinGeckoService = getCoinGeckoService as jest.MockedFunction<
  typeof getCoinGeckoService
>;
const mockGetTwitterIoService = getTwitterIoService as jest.MockedFunction<
  typeof getTwitterIoService
>;

describe('AiPredictionsService', () => {
  let service: AiPredictionsService;
  let repository: Repository<AiPrediction>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockCoinGeckoService = {
    getCoinDetails: jest.fn(),
    getCoinsList: jest.fn(),
  };

  const mockTwitterIoService = {
    getTweetsBySearch: jest.fn(),
  };

  beforeEach(async () => {
    // Reset all mocks before each test
    jest.clearAllMocks();

    // Mock the service factory functions
    mockGetCoinGeckoService.mockReturnValue(mockCoinGeckoService);
    mockGetTwitterIoService.mockReturnValue(mockTwitterIoService);

    // Setup service mocks
    mockCoinGeckoService.getCoinDetails.mockResolvedValue({
      symbol: 'btc',
      name: 'Bitcoin',
      market_data: {
        current_price: { usd: 50000 },
        price_change_percentage_24h: 1,
        price_change_percentage_7d: 5,
        price_change_percentage_30d: 10,
        roi: { percentage: 200 },
        total_volume: { usd: 1000000 },
        market_cap: { usd: 900000000 },
        market_cap_rank: 1,
        ath: { usd: 60000 },
        ath_date: { usd: '2023-01-01' },
      },
      additional_notices: ['News1', 'News2'],
    });

    mockTwitterIoService.getTweetsBySearch.mockResolvedValue([
      { text: 'Bullish sentiment!' },
      { text: 'Bearish signs detected.' },
    ]);

    // Mock generateObject to return predictable responses
    mockGenerateObject
      .mockResolvedValueOnce({
        object: {
          recommendation: 'buy',
          summary: 'Test summary with analysis',
          risk_level: 'medium',
        },
      } as any)
      .mockResolvedValueOnce({
        object: {
          summary: '# Formatted Test Summary\n\nThis is a formatted summary.',
        },
      } as any);

    const module = await Test.createTestingModule({
      providers: [
        AiPredictionsService,
        {
          provide: getRepositoryToken(AiPrediction),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<AiPredictionsService>(AiPredictionsService);
    repository = module.get<Repository<AiPrediction>>(
      getRepositoryToken(AiPrediction),
    );
  });

  describe('generatePrediction', () => {
    it('should generate and save prediction', async () => {
      const mockPrediction = {
        id: 'test-id',
        crypto_symbol: 'BTC',
        langfuse_trace_id: '',
        recommendation: 'buy' as const,
        summary: '# Formatted Test Summary\n\nThis is a formatted summary.',
        risk_level: 'medium' as const,
        generated_at: new Date(),
      };

      mockRepository.create.mockReturnValue(mockPrediction);
      mockRepository.save.mockResolvedValue(mockPrediction);

      const result = await service.generatePrediction('bitcoin');

      expect(result.crypto_symbol).toBe('BTC');
      expect(result.recommendation).toBe('buy');
      expect(result.summary).toBe(
        '# Formatted Test Summary\n\nThis is a formatted summary.',
      );
      expect(result.risk_level).toBe('medium');
      expect(mockGenerateObject).toHaveBeenCalledTimes(2);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(repository.save).toHaveBeenCalled();
    }, 10000);

    it('should handle errors from CoinGecko/Twitter', async () => {
      mockCoinGeckoService.getCoinDetails.mockRejectedValue(
        new Error('CoinGecko error'),
      );

      await expect(service.generatePrediction('bitcoin')).rejects.toThrow(
        'CoinGecko error',
      );
    }, 10000);

    it('should throw error if saving to DB fails', async () => {
      // Reset mocks for this specific test
      mockGenerateObject
        .mockResolvedValueOnce({
          object: {
            recommendation: 'buy',
            summary: 'Test summary with analysis',
            risk_level: 'medium',
          },
        } as any)
        .mockResolvedValueOnce({
          object: {
            summary: '# Formatted Test Summary\n\nThis is a formatted summary.',
          },
        } as any);

      mockRepository.save.mockRejectedValue(new Error('DB save error'));

      await expect(service.generatePrediction('bitcoin')).rejects.toThrow(
        'DB save error',
      );
    }, 10000);

    it('should handle OpenAI API errors', async () => {
      mockGenerateObject.mockReset();
      mockGenerateObject.mockRejectedValue(new Error('OpenAI API error'));

      await expect(service.generatePrediction('bitcoin')).rejects.toThrow(
        'OpenAI API error',
      );
    }, 10000);
  });
});
