
const jwt = require("jsonwebtoken");

function signToken(payload) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET belum diatur");
  }

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function signMemberToken(memberId) {
  return signToken({
    sub: String(memberId),
    role: "member",
  });
}

function signEmployeeToken(employeeId) {
  return signToken({
    sub: String(employeeId),
    employee_id: String(employeeId),
    role: "employee",
  });
}

function signManagerToken() {
  return signToken({
    sub: "birona-manager",
    role: "manager",
  });
}

function verifyMemberToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = {
  signMemberToken,
  signEmployeeToken,
  signManagerToken,
  verifyMemberToken,
  verifyAccessToken,
};
