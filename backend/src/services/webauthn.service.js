const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require("@simplewebauthn/server");

const AppError = require("../utils/AppError");

function rpId() {
  return String(process.env.WEBAUTHN_RP_ID || "localhost").trim();
}

function rpName() {
  return String(process.env.WEBAUTHN_RP_NAME || "BIRONA").trim();
}

function expectedOrigins() {
  return String(
    process.env.WEBAUTHN_ORIGIN || "http://localhost:5174"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function timeoutMs() {
  const raw = String(
    process.env.ATTENDANCE_LIVENESS_TTL_SECONDS || ""
  ).trim();
  const seconds = raw ? Number(raw) : 90;

  return Math.max(30, Number.isFinite(seconds) ? seconds : 90) * 1000;
}

async function generateRegistration({
  employeeId,
  employee,
  excludeCredentials = [],
}) {
  return generateRegistrationOptions({
    rpName: rpName(),
    rpID: rpId(),
    userName:
      employee?.email ||
      employee?.name ||
      String(employeeId),
    userDisplayName: employee?.name || String(employeeId),
    userID: Buffer.from(String(employeeId), "utf8"),
    timeout: timeoutMs(),
    attestationType: "none",
    excludeCredentials,
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
      authenticatorAttachment: "platform",
    },
    preferredAuthenticatorType: "localDevice",
  });
}

async function verifyRegistration({ response, expectedChallenge }) {
  try {
    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: expectedOrigins(),
      expectedRPID: rpId(),
      requireUserPresence: true,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw new AppError(
        "Pendaftaran perangkat tidak dapat diverifikasi.",
        400,
        "WEBAUTHN_REGISTRATION_FAILED"
      );
    }

    return verification.registrationInfo;
  } catch (error) {
    if (error instanceof AppError) throw error;

    throw new AppError(
      `Pendaftaran perangkat gagal: ${error.message}`,
      400,
      "WEBAUTHN_REGISTRATION_FAILED"
    );
  }
}

async function generateAuthentication({ challenge, credential }) {
  if (!credential?.credential_id) {
    throw new AppError(
      "Perangkat belum terdaftar.",
      403,
      "DEVICE_NOT_REGISTERED"
    );
  }

  return generateAuthenticationOptions({
    rpID: rpId(),
    challenge,
    timeout: timeoutMs(),
    userVerification: "required",
    allowCredentials: [
      {
        id: credential.credential_id,
        ...(Array.isArray(credential.transports) &&
        credential.transports.length
          ? { transports: credential.transports }
          : {}),
      },
    ],
  });
}

async function verifyAuthentication({
  response,
  expectedChallenge,
  credential,
}) {
  try {
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: expectedOrigins(),
      expectedRPID: rpId(),
      requireUserVerification: true,
      credential: {
        id: credential.credential_id,
        publicKey: Buffer.from(
          credential.public_key,
          "base64url"
        ),
        counter: Number(credential.counter || 0),
        ...(Array.isArray(credential.transports)
          ? { transports: credential.transports }
          : {}),
      },
    });

    if (!verification.verified) {
      throw new AppError(
        "Verifikasi passkey gagal.",
        401,
        "WEBAUTHN_VERIFICATION_FAILED"
      );
    }

    return verification.authenticationInfo;
  } catch (error) {
    if (error instanceof AppError) throw error;

    throw new AppError(
      `Verifikasi passkey gagal: ${error.message}`,
      401,
      "WEBAUTHN_VERIFICATION_FAILED"
    );
  }
}

module.exports = {
  rpId,
  rpName,
  expectedOrigins,
  generateRegistration,
  verifyRegistration,
  generateAuthentication,
  verifyAuthentication,
};
