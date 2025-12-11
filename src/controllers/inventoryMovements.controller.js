const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

const MOVE_TYPES = ["IN", "OUT", "ADJUSTMENT"];

async function list(req, res) {
  const productId =
    req.query.productId != null ? toInt(req.query.productId) : NaN;
  const variantId =
    req.query.variantId != null ? toInt(req.query.variantId) : NaN;
  const refOrderId =
    req.query.refOrderId != null ? toInt(req.query.refOrderId) : NaN;
  const type = req.query.type ? String(req.query.type).toUpperCase() : "";

  const where = {};
  if (Number.isFinite(productId)) where.productId = productId;
  if (Number.isFinite(variantId)) where.variantId = variantId;
  if (Number.isFinite(refOrderId)) where.refOrderId = refOrderId;
  if (type) where.type = type;

  const data = await prisma.inventoryMovement.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { product: true, variant: true, order: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.inventoryMovement.findUnique({
    where: { id },
    include: { product: true, variant: true, order: true },
  });

  if (!data)
    return res
      .status(404)
      .json({ ok: false, message: "InventoryMovement not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const productId = toInt(b.productId);
  const variantId = b.variantId == null ? null : toInt(b.variantId);
  const refOrderId = b.refOrderId == null ? null : toInt(b.refOrderId);

  const type = (b.type == null ? "" : String(b.type)).toUpperCase();
  const qty = toInt(b.qty);
  const reason = b.reason == null ? null : String(b.reason);

  if (!Number.isFinite(productId))
    return res
      .status(400)
      .json({ ok: false, message: "productId wajib valid" });
  if (!MOVE_TYPES.includes(type))
    return res.status(400).json({ ok: false, message: "type tidak valid" });
  if (!Number.isFinite(qty) || qty === 0)
    return res
      .status(400)
      .json({ ok: false, message: "qty wajib valid (tidak boleh 0)" });

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product)
    return res
      .status(400)
      .json({ ok: false, message: "Product tidak ditemukan" });

  if (variantId != null) {
    if (!Number.isFinite(variantId))
      return res
        .status(400)
        .json({ ok: false, message: "variantId tidak valid" });

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant)
      return res
        .status(400)
        .json({ ok: false, message: "Variant tidak ditemukan" });
    if (variant.productId !== productId)
      return res
        .status(400)
        .json({ ok: false, message: "variantId bukan milik productId ini" });
  }

  if (refOrderId != null) {
    if (!Number.isFinite(refOrderId))
      return res
        .status(400)
        .json({ ok: false, message: "refOrderId tidak valid" });
    const ord = await prisma.order.findUnique({ where: { id: refOrderId } });
    if (!ord)
      return res
        .status(400)
        .json({ ok: false, message: "Order referensi tidak ditemukan" });
  }

  const data = await prisma.inventoryMovement.create({
    data: {
      productId,
      variantId: variantId == null ? null : variantId,
      refOrderId: refOrderId == null ? null : refOrderId,
      type,
      qty,
      reason,
    },
    include: { product: true, variant: true, order: true },
  });

  res.status(201).json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.inventoryMovement.findUnique({ where: { id } });
  if (!existing)
    return res
      .status(404)
      .json({ ok: false, message: "InventoryMovement not found" });

  await prisma.inventoryMovement.delete({ where: { id } });
  res.json({ ok: true, message: "InventoryMovement deleted" });
}

module.exports = { list, get, create, remove };
