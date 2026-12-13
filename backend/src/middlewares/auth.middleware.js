const { verifyMemberToken } = require("../utils/token");
const { fail } = require("../utils/response");

module.exports = function requireMember(req, res, next) {
  const [scheme, token] = String(req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return fail(res, "Token tidak ditemukan", 401);
  }

  try {
    const payload = verifyMemberToken(token);
    req.memberId = String(payload.sub);
    return next();
  } catch {
    return fail(res, "Token tidak valid atau sudah kedaluwarsa", 401);
  }
};
