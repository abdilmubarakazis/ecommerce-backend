const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const q = (req.query.q || "").toString().trim();
  const where = q
    ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] }
    : {};

  const data = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.user.findUnique({
    where: { id },
    include: { orders: true, addresses: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "User not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ ok: false, message: "name, email, password wajib" });
  }

  const data = await prisma.user.create({
    data: {
      name: String(name),
      email: String(email).toLowerCase(),
      password: String(password), // nanti hash ya
      role: role ? String(role) : undefined,
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.user.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "User not found" });

  const { name, email, password, role } = req.body || {};
  const data = await prisma.user.update({
    where: { id },
    data: {
      ...(name != null ? { name: String(name) } : {}),
      ...(email != null ? { email: String(email).toLowerCase() } : {}),
      ...(password != null ? { password: String(password) } : {}),
      ...(role != null ? { role: String(role) } : {}),
    },
    select: { id: true, name: true, email: true, role: true, updatedAt: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.user.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "User not found" });

  await prisma.user.delete({ where: { id } });
  res.json({ ok: true, message: "User deleted" });
}

module.exports = { list, get, create, update, remove };
