const nodemailer = require("nodemailer");
const AppError = require("../utils/AppError");

function envFlag(value) {
  return ["true", "1", "yes", "on"].includes(
    String(value || "")
      .trim()
      .toLowerCase()
  );
}

function smtpConfig() {
  const host = String(process.env.SMTP_HOST || "").trim();
  const from = String(process.env.SMTP_FROM || "").trim();
  const user = String(process.env.SMTP_USER || "").trim();
  const pass = String(process.env.SMTP_PASS || "");
  const parsedPort = Number.parseInt(process.env.SMTP_PORT || "587", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
  const secureValue = String(process.env.SMTP_SECURE || "")
    .trim()
    .toLowerCase();
  const secure = secureValue
    ? envFlag(secureValue)
    : port === 465;

  return {
    host,
    from,
    user,
    pass,
    port,
    secure,
    configured: Boolean(host && from && (!user || pass)),
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function otpEmailTemplate({ code, minutes, roleLabel }) {
  const safeRole = escapeHtml(roleLabel);
  const safeCode = escapeHtml(code);

  return {
    subject: `Kode OTP Login BIRONA: ${code}`,
    text: [
      `Halo ${roleLabel} BIRONA,`,
      "",
      `Kode OTP login anda adalah: ${code}`,
      `Kode berlaku selama ${minutes} menit.`,
      "",
      "Jangan bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku sebagai tim BIRONA.",
      "Jika anda tidak sedang login, abaikan email ini dan segera ubah password anda.",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#1c1463;max-width:520px;margin:0 auto;padding:24px">
        <h2 style="margin:0 0 12px">Verifikasi Login BIRONA</h2>
        <p style="margin:0 0 16px">Halo <strong>${safeRole}</strong>, masukkan kode OTP berikut untuk melanjutkan login:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:16px 20px;background:#eef4ff;border-radius:12px;text-align:center;color:#0a63c9">${safeCode}</div>
        <p style="margin:16px 0 0">Kode ini berlaku selama <strong>${minutes} menit</strong>.</p>
        <p style="margin:12px 0 0;font-size:13px;color:#555">Jangan bagikan kode ini kepada siapa pun. Jika anda tidak sedang login, abaikan email ini dan segera ubah password anda.</p>
      </div>
    `.trim(),
  };
}

async function sendLoginOtpEmail({ to, code, expiresInSeconds, roleLabel }) {
  const config = smtpConfig();
  const minutes = Math.max(1, Math.ceil(Number(expiresInSeconds || 300) / 60));

  if (!config.configured) {
    if (envFlag(process.env.OTP_DEV_MODE)) {
      console.log(
        `[OTP DEV] role=${roleLabel} email=${to} code=${code} expires=${minutes}m`
      );
      return { transport: "dev" };
    }

    throw new AppError(
      "Layanan email OTP belum dikonfigurasi. Lengkapi SMTP_HOST, SMTP_FROM, SMTP_USER, dan SMTP_PASS di backend/.env.",
      503,
      "EMAIL_NOT_CONFIGURED"
    );
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.user ? { auth: { user: config.user, pass: config.pass } } : {}),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const email = otpEmailTemplate({ code, minutes, roleLabel });

  try {
    await transporter.sendMail({
      from: config.from,
      to,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
  } catch (error) {
    console.error("OTP EMAIL ERROR:", error.message);
    throw new AppError(
      "Gagal mengirim kode OTP ke email. Coba lagi beberapa saat lagi.",
      502,
      "OTP_SEND_FAILED"
    );
  }

  return { transport: "smtp" };
}

module.exports = {
  sendLoginOtpEmail,
};
