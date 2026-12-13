const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const { normalizePhone } = require("../utils/phone");
const { findByPhone } = require("../services/member.service");
const { claimPoints } = require("../services/points.service");

async function claim(req, res) {
  const botKey = String(req.headers["x-chatbot-key"] || "");

  if (!process.env.CHATBOT_API_KEY || botKey !== process.env.CHATBOT_API_KEY) {
    throw new AppError("Unauthorized", 401);
  }

  const phone = normalizePhone(req.body.phone);
  const claimCode = String(req.body.claim_code || "").trim().toUpperCase();

  if (!phone || !claimCode) {
    throw new AppError("phone dan claim_code wajib diisi", 400);
  }

  const member = await findByPhone(phone);
  if (!member) {
    throw new AppError(
      "Member dengan nomor tersebut tidak ditemukan",
      404,
      "MEMBER_NOT_FOUND"
    );
  }

  const result = await claimPoints({
    memberId: member.id,
    claimCode,
    source: "chatbot",
  });

  return ok(res, result, "Klaim poin berhasil");
}

module.exports = { claim };
