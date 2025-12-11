const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

const COUPON_TYPE = ["PERCENT", "FIXED"];

async function list(req, res) {
  const isActive = req.query.isActive;
  const q = req.query.q ? String(req.query.q).trim() : "";

  const where = {};
  if (isActive === "true") where.isActive = true;
  if (isActive === "false") where.isActive = false;
  if (q) where.code = { contains: q };

  const data = await prisma.coupon.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { redemptions: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.coupon.findUnique({
    where: { id },
    include: { redemptions: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Coupon not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const code = (b.code == null ? "" : String(b.code)).trim().toUpperCase();
  const type = (b.type == null ? "" : String(b.type)).toUpperCase();
  const value = toInt(b.value);

  if (!code)
    return res.status(400).json({ ok: false, message: "code wajib diisi" });
  if (!COUPON_TYPE.includes(type))
    return res.status(400).json({ ok: false, message: "type tidak valid" });
  if (!Number.isFinite(value) || value <= 0)
    return res.status(400).json({ ok: false, message: "value wajib > 0" });

  if (type === "PERCENT" && value > 100)
    return res.status(400).json({ ok: false, message: "percent maksimal 100" });

  const data = await prisma.coupon.create({
    data: {
      code,
      type,
      value,
      minSpend: b.minSpend == null ? null : Math.max(0, toInt(b.minSpend) || 0),
      maxDiscount:
        b.maxDiscount == null ? null : Math.max(0, toInt(b.maxDiscount) || 0),
      startAt: b.startAt == null ? null : new Date(b.startAt),
      endAt: b.endAt == null ? null : new Date(b.endAt),
      usageLimit:
        b.usageLimit == null ? null : Math.max(0, toInt(b.usageLimit) || 0),
      isActive: b.isActive == null ? true : !!b.isActive,
    },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Coupon not found" });

  const b = req.body || {};
  const patch = {};

  if (b.code != null) patch.code = String(b.code).trim().toUpperCase();
  if (b.type != null) {
    const t = String(b.type).toUpperCase();
    if (!COUPON_TYPE.includes(t))
      return res.status(400).json({ ok: false, message: "type tidak valid" });
    patch.type = t;
  }
  if (b.value != null) {
    const v = toInt(b.value);
    if (!Number.isFinite(v) || v <= 0)
      return res.status(400).json({ ok: false, message: "value wajib > 0" });
    patch.value = v;
  }
  if (b.minSpend !== undefined)
    patch.minSpend =
      b.minSpend == null ? null : Math.max(0, toInt(b.minSpend) || 0);
  if (b.maxDiscount !== undefined)
    patch.maxDiscount =
      b.maxDiscount == null ? null : Math.max(0, toInt(b.maxDiscount) || 0);
  if (b.startAt !== undefined)
    patch.startAt = b.startAt == null ? null : new Date(b.startAt);
  if (b.endAt !== undefined)
    patch.endAt = b.endAt == null ? null : new Date(b.endAt);
  if (b.usageLimit !== undefined)
    patch.usageLimit =
      b.usageLimit == null ? null : Math.max(0, toInt(b.usageLimit) || 0);
  if (b.isActive !== undefined) patch.isActive = !!b.isActive;

  const data = await prisma.coupon.update({ where: { id }, data: patch });
  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Coupon not found" });

  await prisma.coupon.delete({ where: { id } });
  res.json({ ok: true, message: "Coupon deleted" });
}

module.exports = { list, get, create, update, remove };
