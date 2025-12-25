const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 60 minutes
  limit: 100, // Replace `max` with `limit` (same functionality)
  message: 'too many requests from this IP. Try again after one hour',
  standardHeaders: true, // Enable RFC-compliant `RateLimit-*` headers
  legacyHeaders: false, // Disable deprecated `X-RateLimit-*` headers
  ipv6Subnet: 56, // IPv6 subnet mask (56 is moderate)
});

module.exports = limiter;
