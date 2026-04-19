interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryOn: number[]; // HTTP status codes to retry on
}

const DEFAULT_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
  retryOn: [408, 429, 500, 502, 503, 504],
};

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  config: Partial<RetryConfig> = {}
): Promise<Response> {
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };
  let lastError: Error | null = null;
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= mergedConfig.maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      lastResponse = response;

      // Don't retry on success or client errors (except retryOn codes)
      if (response.ok || !mergedConfig.retryOn.includes(response.status)) {
        return response;
      }

      // Get Retry-After header if available
      const retryAfter = response.headers.get('Retry-After');
      let delay: number;

      if (retryAfter) {
        const seconds = parseInt(retryAfter, 10);
        delay = isNaN(seconds) ? mergedConfig.baseDelay : seconds * 1000;
      } else {
        // Exponential backoff with jitter
        const jitter = Math.random() * 0.5;
        delay = Math.min(
          mergedConfig.baseDelay * Math.pow(mergedConfig.backoffMultiplier, attempt) * (1 + jitter),
          mergedConfig.maxDelay
        );
      }

      if (attempt < mergedConfig.maxRetries) {
        console.warn(`Request failed with ${response.status}, retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${mergedConfig.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    } catch (error) {
      lastError = error as Error;

      // Network errors: retry with backoff
      if (attempt < mergedConfig.maxRetries) {
        const delay = Math.min(
          mergedConfig.baseDelay * Math.pow(mergedConfig.backoffMultiplier, attempt),
          mergedConfig.maxDelay
        );
        console.warn(`Request error: ${(error as Error).message}, retrying in ${Math.round(delay)}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  // All retries exhausted
  if (lastResponse) return lastResponse;
  throw lastError || new Error('Request failed after all retries');
}

// Retry wrapper for async functions
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= mergedConfig.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt < mergedConfig.maxRetries) {
        const delay = Math.min(
          mergedConfig.baseDelay * Math.pow(mergedConfig.backoffMultiplier, attempt),
          mergedConfig.maxDelay
        );
        console.warn(`Operation failed, retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${mergedConfig.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Operation failed after all retries');
}
