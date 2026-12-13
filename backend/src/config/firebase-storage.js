
const { getStorage } = require("firebase-admin/storage");

const bucketName = process.env.FIREBASE_STORAGE_BUCKET;

if (!bucketName) {
  throw new Error("FIREBASE_STORAGE_BUCKET belum diatur di .env");
}

const bucket = getStorage().bucket(bucketName);

module.exports = bucket;
