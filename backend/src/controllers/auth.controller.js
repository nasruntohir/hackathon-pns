const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { normalizePhone } = require("../utils/phone");
const { signMemberToken } = require("../utils/token");
const {
  createMember,
  findByEmail,
  findByPhone,
  getMemberPayload,
} = require("../services/member.service");
const {
  beginRegistrationOtp,
  resendRegistrationOtp,
  verifyRegistrationOtp,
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

  const [existingEmail, existingPhone] = await Promise.all([
    findByEmail(email),
    findByPhone(phone),
  ]);

  if (existingEmail || existingPhone) {
    throw new AppError(
      "Email atau nomor WhatsApp sudah terdaftar",
      409,
      "DUPLICATE_MEMBER"
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const challenge = await beginRegistrationOtp({
    name,
    email,
    phone,
    passwordHash,
  });

  return ok(
    res,
    {
      otp_required: true,
      ...challenge,
    },
    "Kode OTP telah dikirim ke email untuk verifikasi pendaftaran"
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

  const payload = await getMemberPayload(member.id);

  if (!payload) {
    throw new AppError(
      "Akun member tidak ditemukan. Silakan hubungi admin.",
      403,
      "MEMBER_NOT_AVAILABLE"
    );
  }

  return ok(
    res,
    {
      token: signMemberToken(member.id),
      member: payload,
    },
    "Login Member berhasil"
  );
}

async function verifyOtp(req, res) {
  const challengeId = req.body.challenge_id || req.body.challengeId;
  const code = req.body.code;
  const registration = await verifyRegistrationOtp({ challengeId, code });

  if (
    !registration.name ||
    !registration.email ||
    !registration.phone ||
    !registration.password_hash
  ) {
    throw new AppError(
      "Data pendaftaran tidak lengkap. Silakan daftar ulang.",
      400,
      "INVALID_REGISTRATION"
    );
  }

  let created;

  try {
    created = await createMember({
      name: registration.name,
      email: registration.email,
      phone: registration.phone,
      passwordHash: registration.password_hash,
    });
  } catch (error) {
    if (
      error.code === "DUPLICATE_MEMBER" ||
      error.status === 409 ||
      error.statusCode === 409
    ) {
      throw new AppError(
        "Email atau nomor WhatsApp sudah terdaftar. Silakan login.",
        409,
        "DUPLICATE_MEMBER"
      );
    }
    throw error;
  }

  const member = await getMemberPayload(created.id);

  return ok(
    res,
    {
      token: signMemberToken(created.id),
      member,
    },
    "Registrasi berhasil"
  );
}

async function resendOtp(req, res) {
  const challengeId = req.body.challenge_id || req.body.challengeId;
  const challenge = await resendRegistrationOtp({ challengeId });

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
