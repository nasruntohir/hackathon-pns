const { ok } = require("../utils/response");
const financeService = require("../services/finance.service");

async function daily(req, res) {
  const summary = await financeService.getDailySummary({
    days: req.query.days,
  });

  return ok(res, summary);
}

async function entries(req, res) {
  const list = await financeService.listEntries({
    limit: req.query.limit,
  });

  return ok(res, list);
}

module.exports = { daily, entries };
