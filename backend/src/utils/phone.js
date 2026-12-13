function normalizePhone(value) {
  let digits = String(value || "").replace(/\D/g, "");

  if (digits.startsWith("62")) {
    digits = "0" + digits.slice(2);
  }

  return digits;
}

module.exports = { normalizePhone };
