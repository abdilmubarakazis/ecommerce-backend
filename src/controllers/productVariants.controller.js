const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const productId =
    req.query.productId != null ? toInt(req.query.productId) : NaN;
  const q = (req.query.q || "").toString().trim();

  const where = {};
  if (Number.isFinite(productId)) where.productId = productId;
  if (q)
    where.OR = [
      { sku: { contains: q } },
      { color: { contains: q } },
      { size: { contains: q } },
    ];

  const data = await prisma.productVariant.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { product: true, images: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.productVariant.findUnique({
    where: { id },
    include: { product: true, images: true, orderItems: true },
  });

  if (!data)
    return res
      .status(404)
      .json({ ok: false, message: "ProductVariant not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const productId = toInt(b.productId);

  if (!Number.isFinite(productId)) {
    return res
      .status(400)
      .json({ ok: false, message: "productId wajib valid" });
  }

  const data = await prisma.productVariant.create({
    data: {
      productId,
      sku: b.sku ?? null,
      color: b.color ?? null,
      size: b.size ?? null,
      price: b.price == null ? null : toInt(b.price),
      stock: b.stock == null ? null : toInt(b.stock),
      isActive: b.isActive == null ? true : !!b.isActive,
    },
    include: { product: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.productVariant.findUnique({ where: { id } });
  if (!exists)
    return res
      .status(404)
      .json({ ok: false, message: "ProductVariant not found" });

  const b = req.body || {};
  const data = await prisma.productVariant.update({
    where: { id },
    data: {
      ...(b.sku !== undefined ? { sku: b.sku } : {}),
      ...(b.color !== undefined ? { color: b.color } : {}),
      ...(b.size !== undefined ? { size: b.size } : {}),
      ...(b.price !== undefined
        ? { price: b.price == null ? null : toInt(b.price) }
        : {}),
      ...(b.stock !== undefined
        ? { stock: b.stock == null ? null : toInt(b.stock) }
        : {}),
      ...(b.isActive !== undefined ? { isActive: !!b.isActive } : {}),
    },
    include: { product: true, images: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.productVariant.findUnique({ where: { id } });
  if (!exists)
    return res
      .status(404)
      .json({ ok: false, message: "ProductVariant not found" });

  await prisma.productVariant.delete({ where: { id } });
  res.json({ ok: true, message: "ProductVariant deleted" });
}

module.exports = { list, get, create, update, remove };
