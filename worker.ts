/**
 * TRMNL Stock Vest Plugin - Cloudflare Worker
 * 
 * This worker fetches current stock prices and calculates vest details
 * 
 * Query params:
 * - ticker: Stock ticker symbol (e.g., AAPL)
 * - shares: Number of shares vesting
 * - vestDate: Vest date in ISO format (YYYY-MM-DD)
 * - apiKey: finnhub API key (optional, can use environment variable)
 * 
 * Returns: JSON with stock price, USD value, days until vest, etc.
 */

interface StockData {
  ticker: string;
  shares: number;
  vestDate: string;
  currentPrice: number;
  usdValue: number;
  daysUntilVest: number;
  vestDateFormatted: string;
  dayChangeDollars: number;
  dayChangePercent: number;
  error?: string;
}

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    // Parse query parameters
    const url = new URL(request.url);
    const ticker = url.searchParams.get('ticker')?.toUpperCase();
    const sharesStr = url.searchParams.get('shares');
    const vestDate = url.searchParams.get('vestDate');
    const apiKey = url.searchParams.get('apiKey') || env.FINNHUB_API_KEY;

    // Validation
    if (!ticker || !sharesStr || !vestDate || !apiKey) {
      return new Response(
        JSON.stringify({
          error: 'Missing required parameters: ticker, shares, vestDate, and apiKey (or set FINNHUB_API_KEY)',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const shares = parseFloat(sharesStr);
    if (isNaN(shares) || shares <= 0) {
      return new Response(
        JSON.stringify({ error: 'shares must be a positive number' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validate vest date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(vestDate)) {
      return new Response(
        JSON.stringify({ error: 'vestDate must be in YYYY-MM-DD format' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    try {
      // Fetch stock price from finnhub
      const finnhubUrl = `https://finnhub.io/api/v1/quote?symbol=${ticker}&token=${apiKey}`;
      const priceResponse = await fetch(finnhubUrl);

      if (!priceResponse.ok) {
        return new Response(
          JSON.stringify({ error: `Failed to fetch stock price: ${priceResponse.statusText}` }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const priceData = await priceResponse.json();

      // Check if ticker is valid
      if (!priceData.c) {
        return new Response(
          JSON.stringify({ error: `Invalid ticker: ${ticker}` }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const currentPrice = priceData.c; // current price
      const priceChange = priceData.d || 0; // change in price per share
      const percentChange = priceData.dp || 0; // change in percent

      // Calculate days until vest
      const vestDateObj = new Date(vestDate + 'T00:00:00Z');
      const now = new Date();
      const msPerDay = 24 * 60 * 60 * 1000;
      const daysUntilVest = Math.ceil((vestDateObj.getTime() - now.getTime()) / msPerDay);

      // Calculate USD value
      const usdValue = shares * currentPrice;

      // Calculate day change for entire vest amount
      const dayChangeDollars = shares * priceChange;

      // Format vest date for display (e.g., "Jan 15, 2025")
      const vestDateFormatted = vestDateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });

      const result: StockData = {
        ticker,
        shares,
        vestDate,
        currentPrice: Math.round(currentPrice * 100) / 100, // round to 2 decimals
        usdValue: Math.round(usdValue * 100) / 100,
        daysUntilVest,
        vestDateFormatted,
        dayChangeDollars: Math.round(dayChangeDollars * 100) / 100,
        dayChangePercent: Math.round(percentChange * 100) / 100,
      };

      return new Response(JSON.stringify(result), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'max-age=300', // cache for 5 minutes
        },
      });
    } catch (error) {
      return new Response(
        JSON.stringify({ error: `Server error: ${error instanceof Error ? error.message : 'Unknown error'}` }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  },
};
