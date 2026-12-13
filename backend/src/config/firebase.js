require("dotenv").config();

const path = require("path");
const fs = require("fs");

const {
  initializeApp,
  cert,
  getApps,
} = require("firebase-admin/app");

const { getDatabase } = require("firebase-admin/database");
const { getStorage } = require("firebase-admin/storage");

const serviceAccountPath = path.resolve(
  __dirname,
  "../../../firebase-keys/birona-service-account.json"
);

if (!process.env.FIREBASE_DATABASE_URL) {
  throw new Error("FIREBASE_DATABASE_URL belum diisi di backend/.env");
}

const configuredBucket = String(
  process.env.FIREBASE_STORAGE_BUCKET || ""
).trim();

const useStorage =
  configuredBucket &&
  !configuredBucket.includes("ISI_DARI") &&
  !configuredBucket.includes("CONFIG");

if (!fs.existsSync(serviceAccountPath)) {
  throw new Error("Firebase Service Account JSON tidak ditemukan");
}

const serviceAccount = require(serviceAccountPath);

const firebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: cert(serviceAccount),
      databaseURL: process.env.FIREBASE_DATABASE_URL,
      ...(useStorage ? { storageBucket: configuredBucket } : {}),
    });

const db = getDatabase(firebaseApp);
let bucket = null;

if (useStorage) {
  try {
    bucket = getStorage(firebaseApp).bucket(configuredBucket);
  } catch (error) {
    console.warn(
      "Firebase Storage tidak tersedia; memakai penyimpanan foto gratis di Realtime Database:",
      error.message
    );
  }
}

module.exports = db;
module.exports.bucket = bucket;
