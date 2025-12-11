const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const productId =
    req.query.productId != null ? toInt(req.query.productId) : NaN;
  const variantId =
    req.query.variantId != null ? toInt(req.query.variantId) : NaN;

  const where = {};
  if (Number.isFinite(productId)) where.productId = productId;
  if (Number.isFinite(variantId)) where.variantId = variantId;

  const data = await prisma.productImage.findMany({
    where,
    orderBy: [{ sort: "asc" }, { id: "asc" }],
    include: { product: true, variant: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.productImage.findUnique({
    where: { id },
    include: { product: true, variant: true },
  });

  if (!data)
    return res
      .status(404)
      .json({ ok: false, message: "ProductImage not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const productId = toInt(b.productId);
  const variantId = b.variantId == null ? null : toInt(b.variantId);
  const sort = b.sort == null ? 0 : toInt(b.sort);

  if (!Number.isFinite(productId)) {
    return res
      .status(400)
      .json({ ok: false, message: "productId wajib valid" });
  }
  if (b.url == null || String(b.url).trim().length < 3) {
    return res.status(400).json({ ok: false, message: "url wajib diisi" });
  }
  if (variantId != null && !Number.isFinite(variantId)) {
    return res
      .status(400)
      .json({ ok: false, message: "variantId tidak valid" });
  }
  if (!Number.isFinite(sort)) {
    return res.status(400).json({ ok: false, message: "sort tidak valid" });
  }

  const data = await prisma.productImage.create({
    data: {
      productId,
      variantId,
      url: String(b.url).trim(),
      alt: b.alt == null ? null : String(b.alt),
      sort,
    },
    include: { product: true, variant: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.productImage.findUnique({ where: { id } });
  if (!exists)
    return res
      .status(404)
      .json({ ok: false, message: "ProductImage not found" });

  const b = req.body || {};

  let variantIdPatch;
  if (b.variantId !== undefined) {
    variantIdPatch = b.variantId == null ? null : toInt(b.variantId);
    if (variantIdPatch != null && !Number.isFinite(variantIdPatch)) {
      return res
        .status(400)
        .json({ ok: false, message: "variantId tidak valid" });
    }
  }

  const data = await prisma.productImage.update({
    where: { id },
    data: {
      ...(b.productId !== undefined ? { productId: toInt(b.productId) } : {}),
      ...(b.url !== undefined
        ? { url: b.url == null ? "" : String(b.url).trim() }
        : {}),
      ...(b.alt !== undefined
        ? { alt: b.alt == null ? null : String(b.alt) }
        : {}),
      ...(b.sort !== undefined ? { sort: toInt(b.sort) } : {}),
      ...(b.variantId !== undefined ? { variantId: variantIdPatch } : {}),
    },
    include: { product: true, variant: true },
  });

  // basic validation post-patch
  if (!data.url || data.url.trim().length < 3) {
    return res.status(400).json({ ok: false, message: "url wajib diisi" });
  }

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.productImage.findUnique({ where: { id } });
  if (!exists)
    return res
      .status(404)
      .json({ ok: false, message: "ProductImage not found" });

  await prisma.productImage.delete({ where: { id } });
  res.json({ ok: true, message: "ProductImage deleted" });
}

module.exports = { list, get, create, update, remove };
