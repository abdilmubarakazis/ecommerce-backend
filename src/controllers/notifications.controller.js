const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

const TYPES = ["ORDER", "PAYMENT", "PROMO", "SYSTEM"];
const STATUS = ["QUEUED", "SENT", "FAILED", "READ"];

async function list(req, res) {
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;
  const type = req.query.type ? String(req.query.type).toUpperCase() : "";
  const status = req.query.status ? String(req.query.status).toUpperCase() : "";

  const where = {};
  if (Number.isFinite(userId)) where.userId = userId;
  if (type) where.type = type;
  if (status) where.status = status;

  const data = await prisma.notification.findMany({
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

  const data = await prisma.notification.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!data)
    return res
      .status(404)
      .json({ ok: false, message: "Notification not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const userId = b.userId == null ? null : toInt(b.userId);
  const type = (b.type == null ? "" : String(b.type)).toUpperCase();
  const title = (b.title == null ? "" : String(b.title)).trim();

  if (!TYPES.includes(type))
    return res.status(400).json({ ok: false, message: "type tidak valid" });
  if (!title)
    return res.status(400).json({ ok: false, message: "title wajib" });

  if (userId != null && !Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId tidak valid" });
  if (userId != null) {
    const u = await prisma.user.findUnique({ where: { id: userId } });
    if (!u)
      return res
        .status(400)
        .json({ ok: false, message: "User tidak ditemukan" });
  }

  const data = await prisma.notification.create({
    data: {
      userId,
      type,
      title,
      message: b.message == null ? null : String(b.message),
      payload: b.payload == null ? null : b.payload,
      status: b.status ? String(b.status).toUpperCase() : "QUEUED",
      sentAt: b.sentAt == null ? null : new Date(b.sentAt),
    },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing)
    return res
      .status(404)
      .json({ ok: false, message: "Notification not found" });

  const b = req.body || {};
  const patch = {};

  if (b.status != null) {
    const s = String(b.status).toUpperCase();
    if (!STATUS.includes(s))
      return res.status(400).json({ ok: false, message: "status tidak valid" });
    patch.status = s;
    if (s === "SENT") patch.sentAt = new Date();
  }
  if (b.title != null) patch.title = String(b.title).trim();
  if (b.message !== undefined)
    patch.message = b.message == null ? null : String(b.message);
  if (b.payload !== undefined)
    patch.payload = b.payload == null ? null : b.payload;

  const data = await prisma.notification.update({ where: { id }, data: patch });
  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.notification.findUnique({ where: { id } });
  if (!existing)
    return res
      .status(404)
      .json({ ok: false, message: "Notification not found" });

  await prisma.notification.delete({ where: { id } });
  res.json({ ok: true, message: "Notification deleted" });
}

module.exports = { list, get, create, update, remove };
