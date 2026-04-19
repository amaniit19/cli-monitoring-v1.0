interface RateLimitEntry {
  timestamps: number[];
  lastClean: number;
}

type RateLimitTier = 'auth' | 'api' | 'export' | 'upload';

const LIMITS: Record<RateLimitTier, { maxRequests: number; windowMs: number }> = {
  auth: { maxRequests: 10, windowMs: 60 * 1000 },
  api: { maxRequests: 60, windowMs: 60 * 1000 },
  export: { maxRequests: 5, windowMs: 60 * 1000 },
  upload: { maxRequests: 10, windowMs: 60 * 1000 },
};

const store = new Map<string, RateLimitEntry>();

function cleanup(key: string, entry: RateLimitEntry, now: number) {
  const windowMs = 5 * 60 * 1000; // Keep 5 minutes of data
  entry.timestamps = entry.timestamps.filter(ts => now - ts < windowMs);
  if (entry.timestamps.length === 0) {
    store.delete(key);
  }
}

export function rateLimit(ip: string, tier: RateLimitTier): { success: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const { maxRequests, windowMs } = LIMITS[tier];
  const key = `${ip}:${tier}`;

  let entry = store.get(key);
  if (!entry) {
    entry = { timestamps: [], lastClean: now };
    store.set(key, entry);
  }

  // Cleanup old entries
  entry.timestamps = entry.timestamps.filter(ts => now - ts < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldestInWindow = entry.timestamps[0];
    return {
      success: false,
      remaining: 0,
      resetAt: oldestInWindow + windowMs,
    };
  }

  entry.timestamps.push(now);
  return {
    success: true,
    remaining: maxRequests - entry.timestamps.length,
    resetAt: now + windowMs,
  };
}

// Periodic cleanup of all entries
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    cleanup(key, entry, now);
  }
}, 5 * 60 * 1000);
