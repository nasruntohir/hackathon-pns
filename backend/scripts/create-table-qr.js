require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/config/firebase");

function getLanIp() {
  const interfaces = os.networkInterfaces();

  for (const addresses of Object.values(interfaces)) {
    for (const address of addresses || []) {
      if (address.family === "IPv4" && !address.internal) {
        return address.address;
      }
    }
  }

  return null;
}

(async () => {
  const tableNumber = process.argv[2] || "A1";
  const branch = process.argv[3] || process.env.BRANCH || "BIRONA";

  const snapshot = await db.ref("qrCodes").once("value");
  const qrCodes = snapshot.val() || {};

  let token = null;

  for (const [key, qr] of Object.entries(qrCodes)) {
    if (
      String(qr.table_number) === String(tableNumber) &&
      String(qr.branch) === String(branch)
    ) {
      token = qr.token || key;
      break;
    }
  }

  if (!token) {
    token = crypto.randomBytes(32).toString("hex");

    await db.ref(`qrCodes/${token}`).set({
      token,
      table_number: tableNumber,
      branch,
      is_active: true,
      created_at: new Date().toISOString(),
    });

    console.log("QR meja baru dibuat di Firebase.");
  } else {
    console.log("QR meja sudah ada, memakai token lama.");
  }

  let webUrl = process.env.WEB_URL || "http://localhost:5174";
  const lanIp = getLanIp();

  if (lanIp && /localhost|127\.0\.0\.1/.test(webUrl)) {
    webUrl = webUrl.replace(/localhost|127\.0\.0\.1/, lanIp);
  }

  const scanUrl = `${webUrl}/member/scan?token=${token}`;

  console.log(`Meja   : ${tableNumber}`);
  console.log(`Cabang : ${branch}`);
  console.log(`URL    : ${scanUrl}`);

  try {
    const QRCode = require("qrcode");
    const outDir = path.join(__dirname, "..", "qrcodes");
    fs.mkdirSync(outDir, { recursive: true });
    const fileName = `meja-${tableNumber.replace(/[^a-zA-Z0-9-_]/g, "_")}.png`;
    const filePath = path.join(outDir, fileName);

    await QRCode.toFile(filePath, scanUrl, { width: 600, margin: 2 });
    console.log(`Gambar : ${filePath}`);
  } catch (error) {
    if (error.code === "MODULE_NOT_FOUND") {
      console.log("Package qrcode belum ada. Jalankan: npm install qrcode");
    } else {
      console.error("Gagal membuat gambar QR:", error.message);
    }
  }

  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
