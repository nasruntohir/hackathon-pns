const db = require("../config/firebase");

const TIERS_PATH = "tiers";

async function getTiers() {
  const snapshot = await db.ref(TIERS_PATH).once("value");
  const value = snapshot.val() || {};

  return Object.entries(value)
    .map(([id, item]) => ({
      name: item.name || id,
      min_points: Number(item.min_points) || 0,
      benefits: Array.isArray(item.benefits) ? item.benefits : [],
      sort_order: Number(item.sort_order) || 0,
    }))
    .sort((a, b) => a.min_points - b.min_points);
}

function resolveTier(lifetimePoints, tiers) {
  const points = Number(lifetimePoints) || 0;
  let current = tiers[0] || { name: "Bronze", min_points: 0 };

  for (const tier of tiers) {
    if (points >= tier.min_points) current = tier;
  }

  return current;
}

async function getTierSnapshot(lifetimePoints) {
  const points = Number(lifetimePoints) || 0;
  const tiers = await getTiers();

  if (!tiers.length) {
    return {
      tier: "Bronze",
      current_tier_min_points: 0,
      next_tier: null,
      next_tier_min_points: null,
      tier_progress_percent: 100,
    };
  }

  const current = resolveTier(points, tiers);
  const next = tiers.find((tier) => tier.min_points > current.min_points) || null;

  let progress = 100;

  if (next) {
    const span = next.min_points - current.min_points;
    progress =
      span <= 0 ? 100 : ((points - current.min_points) / span) * 100;
  }

  return {
    tier: current.name,
    current_tier_min_points: current.min_points,
    next_tier: next ? next.name : null,
    next_tier_min_points: next ? next.min_points : null,
    tier_progress_percent: Math.round(Math.max(0, Math.min(100, progress))),
  };
}

module.exports = { getTiers, resolveTier, getTierSnapshot };
