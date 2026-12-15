const { rateLimit } = require("express-rate-limit");

function buildLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message,
      code: "RATE_LIMITED",
    },
  });
}

const attendanceLimiter = buildLimiter({
  windowMs: 60 * 1000,
  limit: 30,
  message:
    "Terlalu banyak permintaan absensi. Tunggu sebentar lalu coba lagi.",
});

const deviceRegistrationLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message:
    "Terlalu banyak percobaan pendaftaran perangkat. Hubungi manager.",
});

module.exports = {
  attendanceLimiter,
  deviceRegistrationLimiter,
};
