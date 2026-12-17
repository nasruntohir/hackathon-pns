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

const loginLimiter = buildLimiter({
  windowMs: 60 * 1000,
  limit: 20,
  message: "Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.",
});

const otpRequestLimiter = buildLimiter({
  windowMs: 60 * 1000,
  limit: 10,
  message:
    "Terlalu banyak permintaan kode OTP. Tunggu sebentar lalu coba lagi.",
});

const otpVerifyLimiter = buildLimiter({
  windowMs: 60 * 1000,
  limit: 20,
  message:
    "Terlalu banyak percobaan verifikasi OTP. Tunggu sebentar lalu coba lagi.",
});

const otpResendLimiter = buildLimiter({
  windowMs: 60 * 1000,
  limit: 10,
  message:
    "Terlalu banyak permintaan kirim ulang OTP. Tunggu sebentar lalu coba lagi.",
});

module.exports = {
  attendanceLimiter,
  loginLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  otpResendLimiter,
};
