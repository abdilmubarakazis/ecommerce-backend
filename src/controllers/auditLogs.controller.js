const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;
  const action = req.query.action ? String(req.query.action).trim() : "";
  const entity = req.query.entity ? String(req.query.entity).trim() : "";

  const where = {};
  if (Number.isFinite(userId)) where.userId = userId;
  if (action) where.action = { contains: action };
  if (entity) where.entity = { contains: entity };

  const data = await prisma.auditLog.findMany({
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

  const data = await prisma.auditLog.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "AuditLog not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * payload: { userId?, action, entity?, entityId?, meta? }
   */
  const b = req.body || {};
  const userId = b.userId == null ? null : toInt(b.userId);
  const action = (b.action == null ? "" : String(b.action)).trim();
  if (!action)
    return res.status(400).json({ ok: false, message: "action wajib diisi" });

  if (userId != null && !Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId tidak valid" });
  if (userId != null) {
    const u = await prisma.user.findUnique({ where: { id: userId } });
    if (!u)
      return res
        .status(400)
        .json({ ok: false, message: "User tidak ditemukan" });
  }

  const data = await prisma.auditLog.create({
    data: {
      userId,
      action,
      entity: b.entity == null ? null : String(b.entity),
      entityId: b.entityId == null ? null : toInt(b.entityId),
      meta: b.meta == null ? null : b.meta,
    },
  });

  res.status(201).json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.auditLog.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "AuditLog not found" });

  await prisma.auditLog.delete({ where: { id } });
  res.json({ ok: true, message: "AuditLog deleted" });
}

module.exports = { list, get, create, remove };
