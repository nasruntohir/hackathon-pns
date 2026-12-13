function ok(res, data = null, message = "OK", status = 200) {
  return res.status(status).json({ success: true, message, data });
}

function fail(res, message, status = 400, code = null) {
  return res.status(status).json({
    success: false,
    message,
    ...(code ? { code } : {}),
  });
}

module.exports = { ok, fail };
