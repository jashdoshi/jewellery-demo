/** Route: today's rates for a "gold rate today" line. Rupees per gram of fine metal and per carat of gold. */
import { json, route } from '@/server/http';
import { getRateBoard } from '@/server/rates/service';

export const GET = route(async () => {
  const board = await getRateBoard();
  const gold = board.effective.gold;
  return json(
    {
      perGram: board.effective,
      gold: gold
        ? {
            '24KT': gold,
            '22KT': Math.round((gold * 22) / 24),
            '18KT': Math.round((gold * 18) / 24),
            '14KT': Math.round((gold * 14) / 24),
          }
        : null,
      updatedAt:
        Object.values(board.lastGood)
          .map((row) => row?.at)
          .filter(Boolean)
          .sort()
          .pop() ?? null,
      unit: 'paise',
    },
    {
      headers: {
        'cache-control': 'public, s-maxage=300, stale-while-revalidate=3600',
      },
    },
  );
});
