const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const REFRESH_COOLDOWN_MS = 30 * 1000; // 30 seconds cooldown for manual refresh
const TROY_OUNCE_TO_GRAMS = 31.1034768;

let cachedEntry = null; // { data, fetchedAt }
let inFlightPromise = null;

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${url}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFromMetalsDev() {
  const apiKey = process.env.METALS_DEV_API_KEY;
  if (!apiKey) {
    throw new Error('METALS_DEV_API_KEY is not configured');
  }

  const url = `https://api.metals.dev/v1/latest?api_key=${encodeURIComponent(apiKey)}&currency=INR&unit=g`;
  const payload = await fetchJsonWithTimeout(url);

  if (!payload || payload.status !== 'success' || !payload.metals) {
    throw new Error('Invalid response structure from Metals.Dev');
  }

  const gold = Number(payload.metals.gold);
  const silver = Number(payload.metals.silver);

  if (!Number.isFinite(gold) || gold <= 0 || !Number.isFinite(silver) || silver <= 0) {
    throw new Error('Invalid numeric metal prices in Metals.Dev response');
  }

  const timestamp =
    (payload.timestamps && (payload.timestamps.metal || payload.timestamps.currency)) ||
    new Date().toISOString();

  return {
    success: true,
    cached: false,
    stale: false,
    source: 'Metals.Dev',
    currency: 'INR',
    unit: 'g',
    gold,
    silver,
    timestamp
  };
}

async function fetchFromPublicSpotFallback() {
  const [au, ag, fx] = await Promise.all([
    fetchJsonWithTimeout('https://api.gold-api.com/price/XAU'),
    fetchJsonWithTimeout('https://api.gold-api.com/price/XAG'),
    fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD')
  ]);

  const usdToInr = Number(fx?.rates?.INR);
  const auUsdPerOz = Number(au?.price);
  const agUsdPerOz = Number(ag?.price);

  if (
    !Number.isFinite(usdToInr) || usdToInr <= 0 ||
    !Number.isFinite(auUsdPerOz) || auUsdPerOz <= 0 ||
    !Number.isFinite(agUsdPerOz) || agUsdPerOz <= 0
  ) {
    throw new Error('Invalid numeric values from public spot fallback');
  }

  const gold = Number(((auUsdPerOz * usdToInr) / TROY_OUNCE_TO_GRAMS).toFixed(2));
  const silver = Number(((agUsdPerOz * usdToInr) / TROY_OUNCE_TO_GRAMS).toFixed(2));
  const timestamp = au?.updatedAt || ag?.updatedAt || new Date().toISOString();

  return {
    success: true,
    cached: false,
    stale: false,
    source: 'Gold-API (Spot)',
    currency: 'INR',
    unit: 'g',
    gold,
    silver,
    timestamp
  };
}

async function fetchLiveMarketPrices() {
  if (process.env.METALS_DEV_API_KEY) {
    try {
      return await fetchFromMetalsDev();
    } catch (err) {
      console.warn('Metals.Dev failed, trying public spot fallback:', err.message);
    }
  }
  return await fetchFromPublicSpotFallback();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const now = Date.now();
  const forceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';

  if (cachedEntry) {
    const age = now - cachedEntry.fetchedAt;
    const withinCache = age < CACHE_TTL_MS;
    const withinCooldown = forceRefresh && age < REFRESH_COOLDOWN_MS;

    if ((!forceRefresh && withinCache) || withinCooldown) {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=60');
      return res.status(200).json({
        ...cachedEntry.data,
        cached: true,
        stale: false
      });
    }
  }

  try {
    if (!inFlightPromise) {
      inFlightPromise = fetchLiveMarketPrices();
    }
    const freshData = await inFlightPromise;
    cachedEntry = { data: freshData, fetchedAt: Date.now() };
    res.setHeader(
      'Cache-Control',
      forceRefresh ? 'no-store' : 'public, s-maxage=300, stale-while-revalidate=60'
    );
    return res.status(200).json(freshData);
  } catch (err) {
    console.warn('Market price fetch failed:', err.message);

    if (cachedEntry) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({
        ...cachedEntry.data,
        cached: true,
        stale: true,
        warning: 'Showing last available price'
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({
      success: false,
      message: 'Market prices temporarily unavailable'
    });
  } finally {
    inFlightPromise = null;
  }
}
