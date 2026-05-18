/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ SECURITY UTILITY FUNCTIONS v2.0                                ║
 * ║ Optimized helper functions for the anti-nuke system          ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('./logger');

class SecurityUtils {
  /**
   * Format time duration from milliseconds
   */
  static formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  /**
   * Create a progress bar string
   */
  static createProgressBar(current, total, length = 20) {
    const progress = Math.round((current / total) * length);
    const empty = length - progress;
    return '█'.repeat(progress) + '░'.repeat(empty);
  }

  /**
   * Sanitize user input to prevent injection
   */
  static sanitize(input) {
    if (!input) return '';
    return input
      .replace(/[<>]/g, '')
      .replace(/@everyone/g, '@everyone\u200b')
      .replace(/@here/g, '@here\u200b')
      .slice(0, 2000);
  }

  /**
   * Truncate text with ellipsis
   */
  static truncate(text, maxLength = 100) {
    if (!text || text.length <= maxLength) return text;
    return text.slice(0, maxLength - 3) + '...';
  }

  /**
   * Generate a random string
   */
  static randomString(length = 10) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Deep clone an object
   */
  static deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Debounce function execution
   */
  static debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Rate limit check for security events - OPTIMIZED
   * Uses Map for O(1) lookups instead of array scanning
   */
  static rateLimitCheck(cache, key, limit, window) {
    const now = Date.now();
    const entry = cache.get(key);

    if (!entry) {
      cache.set(key, { count: 1, firstAttempt: now });
      return { allowed: true, count: 1, resetTime: now + window };
    }

    // Reset if window expired
    if (now - entry.firstAttempt > window) {
      cache.set(key, { count: 1, firstAttempt: now });
      return { allowed: true, count: 1, resetTime: now + window };
    }

    entry.count++;

    if (entry.count > limit) {
      return {
        allowed: false,
        count: entry.count,
        resetTime: entry.firstAttempt + window
      };
    }

    return {
      allowed: true,
      count: entry.count,
      resetTime: entry.firstAttempt + window
    };
  }

  /**
   * Clean expired entries from cache - OPTIMIZED
   * Uses for...of instead of forEach for better performance
   */
  static cleanCache(cache, maxAge = 3600000) {
    const now = Date.now();
    const keysToDelete = [];

    for (const [key, value] of cache) {
      if (value.firstAttempt && now - value.firstAttempt > maxAge) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      cache.delete(key);
    }

    return keysToDelete.length;
  }

  /**
   * Batch process array with concurrency limit
   * Prevents API rate limits while maintaining speed
   */
  static async batchProcess(items, processor, batchSize = 5) {
    const results = [];
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.allSettled(batch.map(processor));
      results.push(...batchResults);
    }
    return results;
  }

  /**
   * Fast check if string contains any of the substrings
   */
  static containsAny(str, substrings) {
    const lowerStr = str.toLowerCase();
    for (const sub of substrings) {
      if (lowerStr.includes(sub.toLowerCase())) return true;
    }
    return false;
  }
}

module.exports = { SecurityUtils };
