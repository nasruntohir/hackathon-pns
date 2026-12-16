const { ok } = require("../utils/response");
const service = require("../services/forecast.service");

async function calculate(req, res) {
  const result = await service.forecast({
    orders: req.body.orders,
    products: req.body.products,
    days: req.body.days,
    historyDays:
      req.body.history_days !== undefined
        ? req.body.history_days
        : req.body.historyDays,
  });

  return ok(res, result);
}

module.exports = { calculate };
