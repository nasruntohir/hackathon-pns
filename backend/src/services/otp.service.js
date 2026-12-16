const crypto = require("crypto");
const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { sendLoginOtpEmail } = require("./email.service");

const CHALLENGES_PATH = "loginChallenges";
const ROLES = {
  member: true,
};
const ROLE_LABELS = {
  member: "Member",
};

function envFlag(value) {
  return ["true", "1", "yes", "on"].includes(
    String(value || "")
      .trim()
      .toLowerCase()
  );
}

function envInt(name, fallback, min, max) {
  const parsed = Number.parseInt(process.env[name] || "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function ttlSeconds() {
  return envInt("OTP_TTL_SECONDS", 300, 60, 900);
}

function resendCooldownSeconds() {
  return envInt("OTP_RESEND_COOLDOWN_SECONDS", 60, 15, 600);
}

function maxAttempts() {
  return envInt("OTP_MAX_ATTEMPTS", 5, 3, 10);
}

function maxResends() {
  return envInt("OTP_MAX_RESENDS", 3, 0, 10);
}

function otpSecret() {
  const secret = String(process.env.OTP_SECRET || process.env.JWT_SECRET || "");
  if (!secret) {
    throw new AppError(
      "OTP_SECRET atau JWT_SECRET belum diatur",
      500,
      "OTP_CONFIG_ERROR"
    );
  }
  return secret;
}

function generateCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

function hashCode(challengeId, code) {
  return crypto
    .createHmac("sha256", otpSecret())
    .update(`${challengeId}:${code}`)
    .digest("hex");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function maskEmail(email) {
  const value = String(email || "").trim().toLowerCase();
  const [local, domain] = value.split("@");

  if (!local || !domain) return "***";

  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function normalizeChallengeId(value) {
  const challengeId = String(value || "").trim();
  if (!/^[a-f0-9]{48}$/.test(challengeId)) {
    throw new AppError(
      "Sesi OTP tidak valid. Silakan login ulang.",
      401,
      "OTP_EXPIRED"
    );
  }
  return challengeId;
}

function normalizeCode(value) {
  const code = String(value || "").trim();
  if (!/^\d{6}$/.test(code)) {
    throw new AppError("Kode OTP harus 6 digit angka", 400, "INVALID_OTP_FORMAT");
  }
  return code;
}

function challengeResponse({ challengeId, email, ttl, cooldown, devCode }) {
  return {
    challenge_id: challengeId,
    email_masked: maskEmail(email),
    expires_in: ttl,
    resend_after: cooldown,
    ...(devCode ? { dev_code: devCode } : {}),
  };
}

async function transactionFromSnapshot(ref, snapshotValue, updateFn) {
  let warmed = false;
  let handled = false;

  const result = await ref.transaction((current) => {
    if (!warmed && current === null && snapshotValue) {
      warmed = true;
      return snapshotValue;
    }

    handled = true;
    return updateFn(current);
  });

  if (!result.committed) {
    return { committed: false };
  }

  if (!handled) {
    await ref.remove().catch(() => {});
    return { committed: false };
  }

  return { committed: true };
}

async function beginLoginOtp({ role, email, memberId = null }) {
  if (!ROLES[role]) {
    throw new AppError("Jenis akun tidak dikenali", 400, "INVALID_ROLE");
  }

  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail) {
    throw new AppError("Email wajib diisi", 400, "EMAIL_REQUIRED");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new AppError("Format email tidak valid", 400, "INVALID_EMAIL");
  }

  const challengeId = crypto.randomBytes(24).toString("hex");
  const code = generateCode();
  const now = Date.now();
  const ttl = ttlSeconds();
  const cooldown = resendCooldownSeconds();
  const ref = db.ref(`${CHALLENGES_PATH}/${challengeId}`);

  await ref.set({
    role,
    email: normalizedEmail,
    member_id: memberId ? String(memberId) : null,
    otp_hash: hashCode(challengeId, code),
    attempts: 0,
    resend_count: 0,
    created_at: now,
    sent_at: now,
    expires_at: now + ttl * 1000,
  });

  try {
    const delivery = await sendLoginOtpEmail({
      to: normalizedEmail,
      code,
      expiresInSeconds: ttl,
      roleLabel: ROLE_LABELS[role],
    });

    const devCode =
      delivery.transport === "dev" && envFlag(process.env.OTP_DEV_SHOW_CODE)
        ? code
        : undefined;

    return challengeResponse({
      challengeId,
      email: normalizedEmail,
      ttl,
      cooldown,
      devCode,
    });
  } catch (error) {
    await ref.remove().catch(() => {});
    throw error;
  }
}

async function resendLoginOtp({ challengeId: rawChallengeId }) {
  const challengeId = normalizeChallengeId(rawChallengeId);
  const ref = db.ref(`${CHALLENGES_PATH}/${challengeId}`);
  const now = Date.now();
  const ttl = ttlSeconds();
  const cooldown = resendCooldownSeconds();
  const cooldownMs = cooldown * 1000;

  const snapshot = await ref.once("value");
  const existing = snapshot.val();

  if (!existing || !ROLES[existing.role]) {
    if (existing) await ref.remove().catch(() => {});
    throw new AppError(
      "Sesi OTP sudah berakhir. Silakan login ulang.",
      401,
      "OTP_EXPIRED"
    );
  }

  if (Number(existing.expires_at || 0) <= now) {
    await ref.remove().catch(() => {});
    throw new AppError(
      "Sesi OTP sudah berakhir. Silakan login ulang.",
      401,
      "OTP_EXPIRED"
    );
  }

  if (now - Number(existing.sent_at || 0) < cooldownMs) {
    throw new AppError(
      "Tunggu sebentar sebelum mengirim ulang kode OTP.",
      429,
      "OTP_RESEND_COOLDOWN"
    );
  }

  if (Number(existing.resend_count || 0) >= maxResends()) {
    throw new AppError(
      "Batas kirim ulang OTP tercapai. Silakan login ulang.",
      429,
      "OTP_RESEND_LIMIT"
    );
  }

  const code = generateCode();
  let reason = null;

  const result = await transactionFromSnapshot(ref, existing, (current) => {
    reason = null;

    if (!current) {
      reason = "missing";
      return;
    }

    if (Number(current.expires_at || 0) <= now) {
      reason = "expired";
      return;
    }

    if (now - Number(current.sent_at || 0) < cooldownMs) {
      reason = "cooldown";
      return;
    }

    if (Number(current.resend_count || 0) >= maxResends()) {
      reason = "limit";
      return;
    }

    return {
      ...current,
      otp_hash: hashCode(challengeId, code),
      attempts: 0,
      sent_at: now,
      expires_at: now + ttl * 1000,
      resend_count: Number(current.resend_count || 0) + 1,
    };
  });

  if (!result.committed) {
    if (reason === "cooldown") {
      throw new AppError(
        "Tunggu sebentar sebelum mengirim ulang kode OTP.",
        429,
        "OTP_RESEND_COOLDOWN"
      );
    }

    if (reason === "limit") {
      throw new AppError(
        "Batas kirim ulang OTP tercapai. Silakan login ulang.",
        429,
        "OTP_RESEND_LIMIT"
      );
    }

    throw new AppError(
      "Sesi OTP sudah berakhir. Silakan login ulang.",
      401,
      "OTP_EXPIRED"
    );
  }

  try {
    const delivery = await sendLoginOtpEmail({
      to: existing.email,
      code,
      expiresInSeconds: ttl,
      roleLabel: ROLE_LABELS[existing.role] || "Pengguna",
    });

    const devCode =
      delivery.transport === "dev" && envFlag(process.env.OTP_DEV_SHOW_CODE)
        ? code
        : undefined;

    return challengeResponse({
      challengeId,
      email: existing.email,
      ttl,
      cooldown,
      devCode,
    });
  } catch (error) {
    await ref.remove().catch(() => {});
    throw error;
  }
}

async function verifyLoginOtp({ challengeId: rawChallengeId, code: rawCode }) {
  const challengeId = normalizeChallengeId(rawChallengeId);
  const code = normalizeCode(rawCode);
  const ref = db.ref(`${CHALLENGES_PATH}/${challengeId}`);
  const now = Date.now();
  const snapshot = await ref.once("value");
  const challenge = snapshot.val();

  if (!challenge || !ROLES[challenge.role]) {
    if (challenge) await ref.remove().catch(() => {});
    throw new AppError(
      "Sesi OTP sudah berakhir. Silakan login ulang.",
      401,
      "OTP_EXPIRED"
    );
  }

  if (Number(challenge.expires_at || 0) <= now) {
    await ref.remove().catch(() => {});
    throw new AppError(
      "Kode OTP sudah kedaluwarsa. Silakan minta kode baru.",
      401,
      "OTP_EXPIRED"
    );
  }

  if (Number(challenge.attempts || 0) >= maxAttempts()) {
    await ref.remove().catch(() => {});
    throw new AppError(
      "Terlalu banyak percobaan kode OTP. Silakan login ulang.",
      429,
      "OTP_LOCKED"
    );
  }

  const expectedHash = hashCode(challengeId, code);
  const valid = safeEqual(expectedHash, challenge.otp_hash);

  if (!valid) {
    let lockedNow = false;
    let remaining = 0;

    const result = await transactionFromSnapshot(ref, challenge, (current) => {
      lockedNow = false;

      if (!current) return;

      const attempts = Number(current.attempts || 0) + 1;

      if (attempts >= maxAttempts()) {
        lockedNow = true;
        return null;
      }

      remaining = maxAttempts() - attempts;
      return { ...current, attempts };
    });

    if (lockedNow) {
      throw new AppError(
        "Terlalu banyak percobaan kode OTP. Silakan login ulang.",
        429,
        "OTP_LOCKED"
      );
    }

    if (!result.committed) {
      throw new AppError(
        "Sesi OTP sudah berakhir. Silakan login ulang.",
        401,
        "OTP_EXPIRED"
      );
    }

    throw new AppError(
      `Kode OTP salah. Sisa percobaan: ${remaining}.`,
      401,
      "INVALID_OTP",
      { attempts_remaining: remaining }
    );
  }

  const consumed = await transactionFromSnapshot(ref, challenge, (current) => {
    if (!current) return;
    if (Number(current.expires_at || 0) <= Date.now()) return;
    if (!safeEqual(expectedHash, current.otp_hash)) return;
    return null;
  });

  if (!consumed.committed) {
    throw new AppError(
      "Kode OTP sudah tidak berlaku. Silakan minta kode baru.",
      401,
      "OTP_EXPIRED"
    );
  }

  return {
    role: challenge.role,
    email: challenge.email,
    member_id: challenge.member_id || null,
  };
}

module.exports = {
  beginLoginOtp,
  resendLoginOtp,
  verifyLoginOtp,
};
