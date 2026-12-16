const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { normalizePhone } = require("../utils/phone");
const { signMemberToken } = require("../utils/token");
const {
  createMember,
  findByEmail,
  getMemberPayload,
} = require("../services/member.service");
const {
  beginLoginOtp,
  resendLoginOtp,
  verifyLoginOtp,
} = require("../services/otp.service");

async function register(req, res) {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = normalizePhone(req.body.phone);
  const password = String(req.body.password || "");

  if (!name) throw new AppError("Nama wajib diisi", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Email tidak valid", 400);
  }
  if (phone.length < 9) {
    throw new AppError("Nomor WhatsApp tidak valid", 400);
  }
  if (password.length < 8) {
    throw new AppError("Password minimal 8 karakter", 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await createMember({ name, email, phone, passwordHash });
  const member = await getMemberPayload(created.id);

  return ok(
    res,
    { token: signMemberToken(created.id), member },
    "Registrasi berhasil",
    201
  );
}

async function login(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    throw new AppError("Email dan password wajib diisi", 400);
  }

  const member = await findByEmail(email);

  if (!member) {
    throw new AppError("Email atau password salah", 401, "INVALID_CREDENTIALS");
  }

  const valid = await bcrypt.compare(password, member.password_hash);

  if (!valid) {
    throw new AppError("Email atau password salah", 401, "INVALID_CREDENTIALS");
  }

  const challenge = await beginLoginOtp({
    role: "member",
    email: member.email || email,
    memberId: member.id,
  });

  return ok(
    res,
    {
      otp_required: true,
      ...challenge,
    },
    "Kode OTP telah dikirim ke email Member"
  );
}

async function verifyOtp(req, res) {
  const challengeId = req.body.challenge_id || req.body.challengeId;
  const code = req.body.code;

  const verified = await verifyLoginOtp({ challengeId, code });

  if (verified.role !== "member") {
    throw new AppError("Jenis akun tidak dikenali", 401, "INVALID_ROLE");
  }

  if (!verified.member_id) {
    throw new AppError(
      "Akun member tidak ditemukan. Silakan login ulang.",
      401,
      "MEMBER_NOT_AVAILABLE"
    );
  }

  const member = await getMemberPayload(verified.member_id);

  if (
    !member ||
    String(member.email || "").trim().toLowerCase() !== verified.email
  ) {
    throw new AppError(
      "Akun member tidak ditemukan. Silakan login ulang.",
      403,
      "MEMBER_NOT_AVAILABLE"
    );
  }

  return ok(
    res,
    {
      token: signMemberToken(member.id),
      member,
    },
    "Login Member berhasil"
  );
}

async function resendOtp(req, res) {
  const challengeId = req.body.challenge_id || req.body.challengeId;
  const challenge = await resendLoginOtp({ challengeId });

  return ok(
    res,
    {
      otp_required: true,
      ...challenge,
    },
    "Kode OTP baru telah dikirim ke email"
  );
}

module.exports = { register, login, verifyOtp, resendOtp };
