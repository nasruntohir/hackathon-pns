const db = require("./src/config/firebase");

async function testConnection() {
  try {
    await db.ref("connection_test").set({
      status: "connected",
      message: "Hello Firebase!"
    });

    console.log("Firebase berhasil terhubung!");

  } catch (error) {
    console.error("Koneksi gagal:", error.message);
  }
}

testConnection();