const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;

  const where = {};
  if (Number.isFinite(userId)) where.userId = userId;

  const data = await prisma.cart.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
    },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.cart.findUnique({
    where: { id },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
    },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Cart not found" });
  res.json({ ok: true, data });
}

async function getByUser(req, res) {
  const userId = toInt(req.params.userId);
  if (!Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "Invalid userId" });

  const data = await prisma.cart.findUnique({
    where: { userId },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
    },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Cart not found" });
  res.json({ ok: true, data });
}

async function upsertForUser(req, res) {
  // bikin cart user jika belum ada
  const userId = toInt(req.params.userId);
  if (!Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "Invalid userId" });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user)
    return res.status(400).json({ ok: false, message: "User tidak ditemukan" });

  const data = await prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: { user: true, items: true },
  });

  res.status(201).json({ ok: true, data });
}

async function clear(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const cart = await prisma.cart.findUnique({ where: { id } });
  if (!cart)
    return res.status(404).json({ ok: false, message: "Cart not found" });

  await prisma.cartItem.deleteMany({ where: { cartId: id } });
  res.json({ ok: true, message: "Cart cleared" });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const cart = await prisma.cart.findUnique({ where: { id } });
  if (!cart)
    return res.status(404).json({ ok: false, message: "Cart not found" });

  await prisma.cart.delete({ where: { id } }); // items cascade by schema onDelete
  res.json({ ok: true, message: "Cart deleted" });
}

module.exports = { list, get, getByUser, upsertForUser, clear, remove };
