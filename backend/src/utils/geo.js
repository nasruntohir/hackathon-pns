const ipaddr = require("ipaddr.js");

const EARTH_RADIUS_M = 6371000;

function envNumber(name, fallback) {
  const raw = process.env[name];

  if (raw === undefined || String(raw).trim() === "") {
    return fallback;
  }

  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function toBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(
    String(value).trim().toLowerCase()
  );
}

function getOfficeConfig() {
  const cidrs = String(process.env.OFFICE_IP_CIDRS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    latitude: envNumber("OFFICE_LAT", null),
    longitude: envNumber("OFFICE_LNG", null),
    radiusM: envNumber("ATTENDANCE_GEOFENCE_RADIUS_M", 100),
    maxGpsAccuracyM: envNumber("ATTENDANCE_MAX_GPS_ACCURACY_M", 50),
    // Default false: akurasi GPS rendah tetap dicatat, tidak menolak absensi.
    // Set ATTENDANCE_ENFORCE_GPS_ACCURACY=true untuk menolak akurasi di atas batas.
    enforceGpsAccuracy: toBoolean(
      process.env.ATTENDANCE_ENFORCE_GPS_ACCURACY,
      false
    ),
    // Default false: attendance is allowed from anywhere as long as GPS is captured.
    // Set ATTENDANCE_ENFORCE_GEOFENCE=true to require attendance within office radius.
    enforceGeofence: toBoolean(
      process.env.ATTENDANCE_ENFORCE_GEOFENCE,
      false
    ),
    requireOfficeIp: toBoolean(
      process.env.ATTENDANCE_REQUIRE_OFFICE_IP,
      false
    ),
    flagIpMismatch: toBoolean(
      process.env.ATTENDANCE_FLAG_IP_MISMATCH,
      false
    ),
    impossibleTravelKmh: envNumber(
      "ATTENDANCE_IMPOSSIBLE_TRAVEL_KMH",
      120
    ),
    cidrs,
    ipConfigured: cidrs.length > 0,
  };
}

function haversineMeters(a, b) {
  if (
    !a ||
    !b ||
    !Number.isFinite(Number(a.latitude)) ||
    !Number.isFinite(Number(a.longitude)) ||
    !Number.isFinite(Number(b.latitude)) ||
    !Number.isFinite(Number(b.longitude))
  ) {
    return null;
  }

  const lat1 = (Number(a.latitude) * Math.PI) / 180;
  const lat2 = (Number(b.latitude) * Math.PI) / 180;
  const deltaLat = lat2 - lat1;
  const deltaLng =
    ((Number(b.longitude) - Number(a.longitude)) * Math.PI) / 180;

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

function normalizeIp(value) {
  const raw = String(value || "").trim();

  if (!raw) return "";

  const forwarded = raw.split(",")[0].trim();

  if (forwarded.startsWith("::ffff:")) {
    return forwarded.slice(7);
  }

  return forwarded;
}

function getClientIp(req) {
  return normalizeIp(
    req?.ip ||
      req?.headers?.["x-forwarded-for"] ||
      req?.socket?.remoteAddress ||
      ""
  );
}

function isIpInCidrs(ip, cidrs) {
  const normalized = normalizeIp(ip);

  if (!normalized || !Array.isArray(cidrs) || !cidrs.length) {
    return false;
  }

  let address;

  try {
    address = ipaddr.parse(normalized);
  } catch {
    return false;
  }

  return cidrs.some((cidr) => {
    try {
      const [range, bits] = ipaddr.parseCIDR(cidr);
      return address.kind() === range.kind() && address.match(range, bits);
    } catch {
      return false;
    }
  });
}

module.exports = {
  getOfficeConfig,
  haversineMeters,
  getClientIp,
  isIpInCidrs,
  normalizeIp,
  toBoolean,
};
