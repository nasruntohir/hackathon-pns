const db = require("../config/firebase");
const AppError = require("../utils/AppError");
const { getTierSnapshot } = require("./tier.service");

const MEMBERS_PATH = "members";
const EMAIL_INDEX = "memberEmails";
const PHONE_INDEX = "memberPhones";

function nowIso() {
  return new Date().toISOString();
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function emailKey(email) {
  return Buffer.from(normalizeEmail(email)).toString("base64url");
}

function publicMember(memberId, member) {
  return {
    id: memberId,
    name: member.name,
    email: member.email,
    phone: member.phone,
    points_balance: Number(member.points_balance) || 0,
    lifetime_points: Number(member.lifetime_points) || 0,
    tier: member.tier || "Bronze",
    profile_photo_url: member.profile_photo_url || null,
    created_at: member.created_at || null,
    updated_at: member.updated_at || null,
  };
}

async function findRawById(memberId) {
  const snapshot = await db
    .ref(`${MEMBERS_PATH}/${memberId}`)
    .once("value");

  if (!snapshot.exists()) return null;

  return { id: memberId, ...snapshot.val() };
}

async function findById(memberId) {
  const member = await findRawById(memberId);
  if (!member) return null;
  return publicMember(memberId, member);
}

async function findByEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const snapshot = await db
    .ref(`${EMAIL_INDEX}/${emailKey(normalized)}`)
    .once("value");

  const memberId = snapshot.val();

  if (memberId) {
    const member = await findRawById(memberId);
    if (member) return member;
  }

  // Fallback untuk member lama yang belum punya entri di index email.
  const membersSnapshot = await db.ref(MEMBERS_PATH).once("value");
  const members = membersSnapshot.val() || {};

  const match = Object.entries(members).find(
    ([, member]) =>
      member && normalizeEmail(member.email) === normalized
  );

  return match ? { id: match[0], ...match[1] } : null;
}

async function findByPhone(phone) {
  const snapshot = await db
    .ref(`${PHONE_INDEX}/${phone}`)
    .once("value");

  const memberId = snapshot.val();
  if (!memberId) return null;

  return findRawById(memberId);
}

async function createMember({ name, email, phone, passwordHash }) {
  const [emailSnapshot, phoneSnapshot] = await Promise.all([
    db.ref(`${EMAIL_INDEX}/${emailKey(email)}`).once("value"),
    db.ref(`${PHONE_INDEX}/${phone}`).once("value"),
  ]);

  if (emailSnapshot.exists() || phoneSnapshot.exists()) {
    throw new AppError(
      "Email atau nomor WhatsApp sudah terdaftar",
      409,
      "DUPLICATE_MEMBER"
    );
  }

  const ref = db.ref(MEMBERS_PATH).push();
  const timestamp = nowIso();

  const payload = {
    name,
    email,
    phone,
    password_hash: passwordHash,
    points_balance: 0,
    lifetime_points: 0,
    tier: "Bronze",
    profile_photo_url: null,
    created_at: timestamp,
    updated_at: timestamp,
  };

  await db.ref().update({
    [`${MEMBERS_PATH}/${ref.key}`]: payload,
    [`${EMAIL_INDEX}/${emailKey(email)}`]: ref.key,
    [`${PHONE_INDEX}/${phone}`]: ref.key,
  });

  return { id: ref.key, ...payload };
}

async function updateMember(memberId, patch) {
  const ref = db.ref(`${MEMBERS_PATH}/${memberId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Member tidak ditemukan", 404);
  }

  const current = snapshot.val();
  const updates = { ...patch, updated_at: nowIso() };

  if (patch.phone && patch.phone !== current.phone) {
    const phoneSnapshot = await db
      .ref(`${PHONE_INDEX}/${patch.phone}`)
      .once("value");

    const existingId = phoneSnapshot.val();

    if (existingId && String(existingId) !== String(memberId)) {
      throw new AppError("Nomor WhatsApp sudah dipakai", 409);
    }

    const multiPath = {
      [`${MEMBERS_PATH}/${memberId}`]: { ...current, ...updates },
      [`${PHONE_INDEX}/${patch.phone}`]: memberId,
    };

    if (current.phone) {
      multiPath[`${PHONE_INDEX}/${current.phone}`] = null;
    }

    await db.ref().update(multiPath);
  } else {
    await ref.update(updates);
  }

  return getMemberPayload(memberId);
}

async function updatePasswordHash(memberId, passwordHash) {
  const ref = db.ref(`${MEMBERS_PATH}/${memberId}`);
  const snapshot = await ref.once("value");

  if (!snapshot.exists()) {
    throw new AppError("Member tidak ditemukan", 404);
  }

  await ref.update({ password_hash: passwordHash, updated_at: nowIso() });
}

async function buildMemberPayload(member) {
  const snapshot = await getTierSnapshot(member.lifetime_points);

  return {
    ...member,
    ...snapshot,
    points: member.points_balance,
  };
}

async function getMemberPayload(memberId) {
  const member = await findById(memberId);
  if (!member) return null;
  return buildMemberPayload(member);
}

module.exports = {
  findById,
  findRawById,
  findByEmail,
  findByPhone,
  createMember,
  updateMember,
  updatePasswordHash,
  buildMemberPayload,
  getMemberPayload,
};
