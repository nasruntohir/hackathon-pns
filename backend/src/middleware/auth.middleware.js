
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      throw new AppError("Token autentikasi diperlukan", 401);
    }

    const token = authorization.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.auth = decoded;

    if (decoded.role === "member") {
      req.memberId = decoded.sub;
    }

    if (decoded.role === "employee") {
      req.employeeId = decoded.employee_id || decoded.sub;
    }

    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);

    return next(
      new AppError("Token tidak valid atau sudah kedaluwarsa", 401)
    );
  }
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(
        new AppError("Kamu tidak memiliki akses ke fitur ini", 403)
      );
    }

    next();
  };
}

module.exports = {
  authenticate,
  allowRoles,
};
