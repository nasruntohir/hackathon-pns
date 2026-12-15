const { imageSize } = require("image-size");
const AppError = require("./AppError");

const MIN_WIDTH = 200;
const MIN_HEIGHT = 200;
const MAX_WIDTH = 4096;
const MAX_HEIGHT = 4096;

function envNumber(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function detectMimeType(buffer) {
  if (!buffer || buffer.length < 12) return null;

  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    buffer.slice(0, 4).toString("ascii") === "RIFF" &&
    buffer.slice(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function normalizeMimeType(value) {
  const mime = String(value || "").toLowerCase();

  if (mime === "image/jpg") return "image/jpeg";
  return mime;
}

function jpegHasExif(buffer) {
  let offset = 2;

  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) break;

    const marker = buffer[offset + 1];

    if (marker === 0xd9 || marker === 0xda) break;

    const length = buffer.readUInt16BE(offset + 2);

    if (length < 2) break;

    if (marker === 0xe1) {
      const header = buffer
        .slice(offset + 4, offset + 10)
        .toString("latin1");

      if (header.startsWith("Exif")) return true;
    }

    offset += 2 + length;
  }

  return false;
}

function pngHasExif(buffer) {
  let offset = 8;

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer
      .slice(offset + 4, offset + 8)
      .toString("ascii");

    if (type === "eXIf") return true;
    if (type === "IEND") break;

    offset += 12 + length;
  }

  return false;
}

function webpHasMetadata(buffer) {
  let offset = 12;

  while (offset + 8 <= buffer.length) {
    const type = buffer
      .slice(offset, offset + 4)
      .toString("ascii");
    const length = buffer.readUInt32LE(offset + 4);

    if (type === "EXIF" || type === "XMP ") return true;

    offset += 8 + length + (length % 2);
  }

  return false;
}

function hasMetadata(buffer, mimeType) {
  if (mimeType === "image/jpeg") return jpegHasExif(buffer);
  if (mimeType === "image/png") return pngHasExif(buffer);
  if (mimeType === "image/webp") return webpHasMetadata(buffer);
  return false;
}

function validateAttendancePhoto(photoBase64) {
  const raw = String(photoBase64 || "").trim();

  if (!raw) {
    throw new AppError("Foto wajib diisi", 400, "PHOTO_REQUIRED");
  }

  let declaredMime = null;
  let base64 = raw;

  const dataUrl = raw.match(
    /^data:(image\/(?:jpeg|jpg|png|webp));base64,([\s\S]+)$/i
  );

  if (dataUrl) {
    declaredMime = normalizeMimeType(dataUrl[1]);
    base64 = dataUrl[2];
  } else if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) {
    throw new AppError(
      "Format foto tidak valid. Gunakan JPEG, PNG, atau WEBP.",
      400,
      "INVALID_PHOTO"
    );
  }

  base64 = base64.replace(/\s+/g, "");

  let buffer;

  try {
    buffer = Buffer.from(base64, "base64");
  } catch {
    throw new AppError("Foto tidak dapat dibaca", 400, "INVALID_PHOTO");
  }

  if (!buffer.length) {
    throw new AppError("Foto kosong", 400, "EMPTY_PHOTO");
  }

  const minBytes = envNumber(
    "ATTENDANCE_MIN_PHOTO_BYTES",
    20 * 1024
  );
  const maxBytes = envNumber(
    "ATTENDANCE_MAX_PHOTO_BYTES",
    2 * 1024 * 1024
  );

  if (buffer.length < minBytes) {
    throw new AppError(
      "Foto terlalu kecil. Ambil ulang dengan resolusi yang lebih baik.",
      400,
      "PHOTO_TOO_SMALL"
    );
  }

  if (buffer.length > maxBytes) {
    throw new AppError(
      "Ukuran foto melebihi batas 2 MB.",
      413,
      "PHOTO_TOO_LARGE"
    );
  }

  const detectedMime = detectMimeType(buffer);

  if (!detectedMime) {
    throw new AppError(
      "Isi file bukan foto JPEG, PNG, atau WEBP yang valid.",
      400,
      "INVALID_PHOTO_SIGNATURE"
    );
  }

  if (declaredMime && declaredMime !== detectedMime) {
    throw new AppError(
      "Tipe foto tidak cocok dengan isi file.",
      400,
      "PHOTO_MIME_MISMATCH"
    );
  }

  let dimensions;

  try {
    dimensions = imageSize(buffer);
  } catch {
    throw new AppError(
      "Dimensi foto tidak dapat dibaca.",
      400,
      "INVALID_PHOTO"
    );
  }

  const width = Number(dimensions.width);
  const height = Number(dimensions.height);

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < MIN_WIDTH ||
    height < MIN_HEIGHT ||
    width > MAX_WIDTH ||
    height > MAX_HEIGHT
  ) {
    throw new AppError(
      "Dimensi foto tidak valid. Gunakan foto minimal 200x200 dan maksimal 4096x4096.",
      400,
      "INVALID_PHOTO_DIMENSION"
    );
  }

  if (hasMetadata(buffer, detectedMime)) {
    throw new AppError(
      "Foto mengandung metadata EXIF. Matikan metadata kamera lalu ambil ulang.",
      400,
      "PHOTO_METADATA_DETECTED"
    );
  }

  const extension =
    detectedMime === "image/jpeg"
      ? "jpg"
      : detectedMime.split("/")[1];

  return {
    buffer,
    mimeType: detectedMime,
    extension,
    size: buffer.length,
    width,
    height,
  };
}

module.exports = {
  validateAttendancePhoto,
  detectMimeType,
};
