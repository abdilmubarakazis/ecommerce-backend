const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;

  const where = {};
  if (Number.isFinite(userId)) where.userId = userId;

  const data = await prisma.address.findMany({
    where,
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }, { id: "desc" }],
    include: { user: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.address.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Address not found" });

  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const userId = toInt(b.userId);

  if (!Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId wajib valid" });

  const required = [
    "name",
    "phone",
    "address1",
    "city",
    "province",
    "postalCode",
  ];
  for (const k of required) {
    if (b[k] == null || String(b[k]).trim().length < 2) {
      return res.status(400).json({ ok: false, message: `${k} wajib diisi` });
    }
  }

  const payload = {
    userId,
    label: b.label == null ? null : String(b.label),
    name: String(b.name).trim(),
    phone: String(b.phone).trim(),
    address1: String(b.address1).trim(),
    address2: b.address2 == null ? null : String(b.address2),
    city: String(b.city).trim(),
    province: String(b.province).trim(),
    postalCode: String(b.postalCode).trim(),
    country: b.country == null ? "ID" : String(b.country).trim(),
    isDefault: !!b.isDefault,
  };

  const data = await prisma.$transaction(async (tx) => {
    if (payload.isDefault) {
      await tx.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: payload,
      include: { user: true },
    });
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.address.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Address not found" });

  const b = req.body || {};
  const nextIsDefault = b.isDefault !== undefined ? !!b.isDefault : undefined;

  const patch = {
    ...(b.label !== undefined
      ? { label: b.label == null ? null : String(b.label) }
      : {}),
    ...(b.name !== undefined ? { name: String(b.name).trim() } : {}),
    ...(b.phone !== undefined ? { phone: String(b.phone).trim() } : {}),
    ...(b.address1 !== undefined
      ? { address1: String(b.address1).trim() }
      : {}),
    ...(b.address2 !== undefined
      ? { address2: b.address2 == null ? null : String(b.address2) }
      : {}),
    ...(b.city !== undefined ? { city: String(b.city).trim() } : {}),
    ...(b.province !== undefined
      ? { province: String(b.province).trim() }
      : {}),
    ...(b.postalCode !== undefined
      ? { postalCode: String(b.postalCode).trim() }
      : {}),
    ...(b.country !== undefined
      ? { country: b.country == null ? "ID" : String(b.country).trim() }
      : {}),
    ...(nextIsDefault !== undefined ? { isDefault: nextIsDefault } : {}),
  };

  const data = await prisma.$transaction(async (tx) => {
    if (nextIsDefault === true) {
      await tx.address.updateMany({
        where: { userId: existing.userId },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id },
      data: patch,
      include: { user: true },
    });
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.address.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Address not found" });

  await prisma.address.delete({ where: { id } });
  res.json({ ok: true, message: "Address deleted" });
}

module.exports = { list, get, create, update, remove };
