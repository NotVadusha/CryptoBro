/* eslint-disable @typescript-eslint/no-unsafe-return */
import axios from 'axios';
import { Tweet } from './types';

interface TwitterIoService {
  getTweetsBySearch: (search: string) => Promise<Tweet[]>;
}

const getTwitterIoService = (): TwitterIoService => {
  const service = axios.create({
    baseURL: process.env.TWITTER_IO_API_URL,
    headers: {
      'X-API-Key': process.env.TWITTER_IO_API_KEY,
    },
  });

  return {
    getTweetsBySearch: async (search: string) => {
      const response = await service.get<{ tweets: Tweet[] }>(
        `/twitter/tweet/advanced_search`,
        {
          params: {
            query: search,
            queryType: 'Top',
          },
        },
      );

      return response.data.tweets;
    },
  };
};

export default getTwitterIoService;
