const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;
  const where = {};
  if (Number.isFinite(userId)) where.userId = userId;

  const data = await prisma.wishlist.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      user: true,
      items: { include: { product: true, variant: true } },
    },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.wishlist.findUnique({
    where: { id },
    include: {
      user: true,
      items: { include: { product: true, variant: true } },
    },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Wishlist not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const userId = toInt(b.userId);
  const name = b.name == null ? "Wishlist" : String(b.name).trim();

  if (!Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId wajib valid" });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user)
    return res.status(400).json({ ok: false, message: "User tidak ditemukan" });

  const data = await prisma.wishlist.create({
    data: { userId, name },
    include: { items: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.wishlist.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Wishlist not found" });

  const b = req.body || {};
  const patch = {};
  if (b.name != null) patch.name = String(b.name).trim();

  const data = await prisma.wishlist.update({
    where: { id },
    data: patch,
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.wishlist.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Wishlist not found" });

  await prisma.wishlist.delete({ where: { id } }); // items cascade
  res.json({ ok: true, message: "Wishlist deleted" });
}

module.exports = { list, get, create, update, remove };
