/**
 * Conservative defaults for rendered-page checks.
 *
 * Keep calibration here instead of scattering thresholds through the crawler.
 */
export const RENDER_CHECKS = {
  navigationTimeoutMs: 20_000,
  settleAfterScrollMs: 1_200,
  overflowTolerancePx: 48,
  minimumVisibleTextLength: 50,
  maximumConsoleIssuesPerPage: 5,
  maximumImageIssuesPerPage: 8,
  maximumPriceIssuesPerPage: 5,
  maximumPriceFieldLength: 320,
} as const

export const THIRD_PARTY_ERROR_PATTERNS = [
  'google-analytics.com',
  'googletagmanager.com',
  'googleadservices.com',
  'doubleclick.net',
  'connect.facebook.net',
  'facebook.com/tr',
  'hotjar.com',
  'clarity.ms',
  'tawk.to',
  'intercom.io',
  'crisp.chat',
  'rdstation.com',
  'hubspot.com',
  'youtube.com',
  'youtube-nocookie.com',
] as const

export const INTENTIONAL_OVERFLOW_HINTS = [
  'carousel',
  'carrossel',
  'slider',
  'swiper',
  'splide',
  'slick',
  'marquee',
  'ticker',
] as const
