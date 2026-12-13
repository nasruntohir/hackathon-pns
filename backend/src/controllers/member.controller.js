const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { normalizePhone } = require("../utils/phone");
const {
  findRawById,
  updateMember,
  updatePasswordHash,
  getMemberPayload,
} = require("../services/member.service");
const { getOrCreateScanSession } = require("../services/scan.service");
const { claimPoints, listPointHistory } = require("../services/points.service");
const voucherService = require("../services/voucher.service");

async function me(req, res) {
  const member = await getMemberPayload(req.memberId);
  if (!member) throw new AppError("Member tidak ditemukan", 404);
  return ok(res, member);
}

async function scan(req, res) {
  const token = String(req.body.token || "").trim();
  if (!token) throw new AppError("Token QR wajib diisi", 400);

  const session = await getOrCreateScanSession({
    memberId: req.memberId,
    token,
  });

  return ok(res, session);
}

async function claim(req, res) {
  const result = await claimPoints({
    memberId: req.memberId,
    claimCode: req.body.claim_code,
    source: "web",
  });

  return ok(res, result, "Berhasil klaim poin");
}

async function history(req, res) {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const offset = Math.max(0, Number(req.query.offset) || 0);

  const rows = await listPointHistory(req.memberId, { limit, offset });

  return ok(res, rows);
}

async function updateProfile(req, res) {
  const patch = {};

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw new AppError("Nama tidak boleh kosong", 400);
    patch.name = name;
  }

  if (req.body.phone !== undefined) {
    const phone = normalizePhone(req.body.phone);
    if (phone.length < 9) {
      throw new AppError("Nomor WhatsApp tidak valid", 400);
    }
    patch.phone = phone;
  }

  if (req.body.profile_photo_url !== undefined) {
    patch.profile_photo_url = String(req.body.profile_photo_url);
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  const member = await updateMember(req.memberId, patch);
  return ok(res, member, "Profil berhasil diperbarui");
}

async function changePassword(req, res) {
  const currentPassword = String(req.body.current_password || "");
  const newPassword = String(req.body.new_password || "");

  if (!currentPassword || !newPassword) {
    throw new AppError("Password lama dan baru wajib diisi", 400);
  }

  if (newPassword.length < 8) {
    throw new AppError("Password baru minimal 8 karakter", 400);
  }

  const member = await findRawById(req.memberId);
  if (!member) throw new AppError("Member tidak ditemukan", 404);

  const valid = await bcrypt.compare(currentPassword, member.password_hash);
  if (!valid) throw new AppError("Password lama salah", 401);

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await updatePasswordHash(req.memberId, passwordHash);

  return ok(res, null, "Password berhasil diubah");
}

async function catalog(req, res) {
  const vouchers = await voucherService.listCatalog(req.memberId);
  return ok(res, vouchers);
}

async function redeemVoucher(req, res) {
  const voucherId = String(req.body.voucher_id || "").trim();
  if (!voucherId) throw new AppError("voucher_id wajib diisi", 400);

  const result = await voucherService.redeemVoucher({
    memberId: req.memberId,
    voucherId,
  });

  return ok(res, result, "Voucher berhasil ditukar", 201);
}

async function myVouchers(req, res) {
  const vouchers = await voucherService.listMyVouchers(req.memberId);
  return ok(res, vouchers);
}

module.exports = {
  me,
  scan,
  claim,
  history,
  updateProfile,
  changePassword,
  catalog,
  redeemVoucher,
  myVouchers,
};
