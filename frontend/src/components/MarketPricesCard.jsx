import React, { useState, useEffect, useCallback } from 'react';
import { Coins, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import { dataService } from '../services/dataService';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export default function MarketPricesCard() {
  const [marketData, setMarketData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadPrices = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    const result = await dataService.getMarketPrices(forceRefresh);
    if (result && result.success) {
      setMarketData(result);
      setError(null);
    } else {
      setMarketData(null);
      setError(result?.message || 'Market prices temporarily unavailable');
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadPrices(false);
    const intervalId = setInterval(() => {
      loadPrices(false);
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [loadPrices]);

  const formatINRPerGram = (val) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val);
  };

  const formatTimestamp = (ts) => {
    if (!ts) return 'Unavailable';
    const date = new Date(ts);
    if (Number.isNaN(date.getTime())) return String(ts);
    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  };

  return (
    <section className="card-glass rounded-2xl border border-charcoal-800 p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-charcoal-900 border border-charcoal-800">
            <Coins className="w-4 h-4 text-gold-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold font-serif text-slate-100">
              Precious Metals Market Reference
            </h3>
            <p className="text-[11px] text-slate-400">
              Spot market reference rates in INR per gram (for reference only, not retail selling price)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {marketData && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                marketData.stale
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {marketData.stale ? 'Last available price' : marketData.cached ? 'Cached' : 'Live Spot'}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadPrices(true)}
            disabled={loading || refreshing}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-charcoal-900 hover:bg-charcoal-800 text-gold-300 border border-charcoal-700 hover:border-gold-500/40 transition flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-charcoal-900/70 border border-charcoal-800 animate-pulse h-24" />
          <div className="p-4 rounded-xl bg-charcoal-900/70 border border-charcoal-800 animate-pulse h-24" />
        </div>
      ) : error && !marketData ? (
        <div className="p-4 rounded-xl bg-charcoal-900/70 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadPrices(true)}
            disabled={refreshing}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition self-start sm:self-auto"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* GOLD CARD */}
            <div className="p-4 rounded-xl border border-gold-500/30 bg-gradient-to-br from-gold-500/15 to-amber-700/5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-gold-400">
                  Gold
                </span>
                <span className="text-[11px] text-slate-400">
                  Spot Gold — Market Reference
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-serif text-slate-100">
                  {formatINRPerGram(marketData?.gold)}
                </span>
                <span className="text-xs text-slate-400">/ g</span>
              </div>
            </div>

            {/* SILVER CARD */}
            <div className="p-4 rounded-xl border border-slate-500/30 bg-gradient-to-br from-slate-500/15 to-slate-800/10 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Silver
                </span>
                <span className="text-[11px] text-slate-400">
                  Spot Silver — Market Reference
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-serif text-slate-100">
                  {formatINRPerGram(marketData?.silver)}
                </span>
                <span className="text-xs text-slate-400">/ g</span>
              </div>
            </div>
          </div>

          {/* Footer metadata */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gold-400" />
              <span>
                <strong className="text-slate-300 font-medium">Last Updated:</strong>{' '}
                {formatTimestamp(marketData?.timestamp)}
              </span>
            </span>
            <span>Source: {marketData?.source || 'Metals.Dev'}</span>
          </div>
        </>
      )}
    </section>
  );
}
