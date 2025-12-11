const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;
  const where = {};
  if (Number.isFinite(userId)) where.userId = userId;

  const data = await prisma.refreshToken.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { user: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.refreshToken.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!data)
    return res
      .status(404)
      .json({ ok: false, message: "RefreshToken not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * payload: { userId, token, expiresAt, revoked? }
   */
  const b = req.body || {};
  const userId = toInt(b.userId);
  const token = (b.token == null ? "" : String(b.token)).trim();
  const expiresAt = b.expiresAt ? new Date(b.expiresAt) : null;

  if (!Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId wajib valid" });
  if (!token)
    return res.status(400).json({ ok: false, message: "token wajib diisi" });
  if (!expiresAt || Number.isNaN(expiresAt.getTime()))
    return res
      .status(400)
      .json({ ok: false, message: "expiresAt wajib valid" });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user)
    return res.status(400).json({ ok: false, message: "User tidak ditemukan" });

  const data = await prisma.refreshToken.create({
    data: {
      userId,
      token,
      expiresAt,
      revoked: b.revoked == null ? false : !!b.revoked,
    },
  });

  res.status(201).json({ ok: true, data });
}

async function revoke(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.refreshToken.findUnique({ where: { id } });
  if (!existing)
    return res
      .status(404)
      .json({ ok: false, message: "RefreshToken not found" });

  const data = await prisma.refreshToken.update({
    where: { id },
    data: { revoked: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.refreshToken.findUnique({ where: { id } });
  if (!existing)
    return res
      .status(404)
      .json({ ok: false, message: "RefreshToken not found" });

  await prisma.refreshToken.delete({ where: { id } });
  res.json({ ok: true, message: "RefreshToken deleted" });
}

module.exports = { list, get, create, revoke, remove };
