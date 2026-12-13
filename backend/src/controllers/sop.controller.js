const AppError = require("../utils/AppError");
const { ok } = require("../utils/response");
const sopService = require("../services/sop.service");

function requireText(value, label) {
  const text = String(value || "").trim();
  if (!text) throw new AppError(`${label} wajib diisi`, 400);
  return text;
}

async function list(req, res) {
  return ok(res, await sopService.listSops());
}

async function create(req, res) {
  const sop = await sopService.createSop({
    title: requireText(req.body.title, "Nama SOP"),
    category: requireText(req.body.category, "Kategori"),
    content: String(req.body.content || "").trim(),
    lastUpdated: req.body.last_updated
      ? String(req.body.last_updated).trim()
      : null,
  });

  return ok(res, sop, "SOP berhasil dibuat", 201);
}

async function update(req, res) {
  const patch = {};

  if (req.body.title !== undefined) {
    patch.title = requireText(req.body.title, "Nama SOP");
  }
  if (req.body.category !== undefined) {
    patch.category = requireText(req.body.category, "Kategori");
  }
  if (req.body.content !== undefined) {
    patch.content = String(req.body.content || "").trim();
  }
  if (req.body.last_updated !== undefined) {
    patch.last_updated = req.body.last_updated
      ? String(req.body.last_updated).trim()
      : null;
  }

  if (!Object.keys(patch).length) {
    throw new AppError("Tidak ada data yang diubah", 400);
  }

  const sop = await sopService.updateSop(req.params.id, patch);
  return ok(res, sop, "SOP berhasil diperbarui");
}

async function remove(req, res) {
  const sop = await sopService.deactivateSop(req.params.id);
  return ok(res, sop, "SOP berhasil dihapus");
}

module.exports = { list, create, update, remove };
