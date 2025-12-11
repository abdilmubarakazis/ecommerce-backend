const { prisma } = require("../lib/prisma");
const toInt = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

async function list(req, res) {
  const orderId = req.query.orderId != null ? toInt(req.query.orderId) : NaN;
  const where = Number.isFinite(orderId) ? { orderId } : {};
  const data = await prisma.orderItem.findMany({
    where,
    orderBy: { id: "desc" },
    include: { order: true, product: true, productVariant: true },
  });
  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.orderItem.findUnique({
    where: { id },
    include: { order: true, product: true, productVariant: true },
  });
  if (!data)
    return res.status(404).json({ ok: false, message: "OrderItem not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const orderId = toInt(b.orderId);
  const productId = toInt(b.productId);
  const variantId = b.variantId == null ? null : toInt(b.variantId);
  const qty = toInt(b.qty);
  const price = toInt(b.price);

  if (
    !Number.isFinite(orderId) ||
    !Number.isFinite(productId) ||
    !Number.isFinite(qty) ||
    qty <= 0 ||
    !Number.isFinite(price)
  ) {
    return res
      .status(400)
      .json({
        ok: false,
        message: "orderId, productId, qty, price wajib valid",
      });
  }

  const data = await prisma.orderItem.create({
    data: {
      orderId,
      productId,
      variantId,
      qty,
      price,
      variant: b.variant ?? null,
    },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.orderItem.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "OrderItem not found" });

  const b = req.body || {};
  const data = await prisma.orderItem.update({
    where: { id },
    data: {
      ...(b.qty != null ? { qty: toInt(b.qty) } : {}),
      ...(b.price != null ? { price: toInt(b.price) } : {}),
      ...(b.variant !== undefined ? { variant: b.variant } : {}),
      ...(b.variantId !== undefined
        ? { variantId: b.variantId == null ? null : toInt(b.variantId) }
        : {}),
    },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.orderItem.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "OrderItem not found" });

  await prisma.orderItem.delete({ where: { id } });
  res.json({ ok: true, message: "OrderItem deleted" });
}

module.exports = { list, get, create, update, remove };
