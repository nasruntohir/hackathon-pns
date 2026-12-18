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
  const created = await createMember({ name, email, phone, passwordHash });
  const member = await getMemberPayload(created.id);

  return ok(
    res,
    {
      token: signMemberToken(created.id),
      member,
    },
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

  if (!member || !member.password_hash) {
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

module.exports = { register, login };
