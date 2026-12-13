const jwt = require("jsonwebtoken");

function signMemberToken(memberId) {
  return jwt.sign(
    { sub: String(memberId), role: "member" },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function verifyMemberToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signMemberToken, verifyMemberToken };
