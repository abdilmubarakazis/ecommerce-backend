// src/controllers/categories.controller.js
const { prisma } = require("../lib/prisma");
const { ensureUniqueSlug } = require("../lib/slug");

const toInt = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

async function list(req, res) {
  const q = (req.query.q || "").toString().trim();

  const where = {};
  if (q) where.OR = [{ name: { contains: q } }, { slug: { contains: q } }];

  const data = await prisma.category.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { products: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.category.findUnique({
    where: { id },
    include: { products: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Category not found" });

  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};

  if (!b.name) {
    return res.status(400).json({ ok: false, message: "name wajib" });
  }

  // slug otomatis + unik
  const baseSlug =
    b.slug != null && String(b.slug).trim() ? String(b.slug) : String(b.name);
  const slug = await ensureUniqueSlug(prisma, "category", baseSlug);

  const data = await prisma.category.create({
    data: {
      name: String(b.name).trim(),
      slug,
    },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.category.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Category not found" });

  const b = req.body || {};

  // slug optional, tapi kalau name berubah & slug tidak dikirim, kita auto update slug juga
  let nextSlug;
  if (b.slug != null) {
    const s = String(b.slug).trim();
    const base = s ? s : b.name != null ? String(b.name) : exists.name;
    nextSlug = await ensureUniqueSlug(prisma, "category", base, id);
  } else if (b.name != null) {
    nextSlug = await ensureUniqueSlug(prisma, "category", String(b.name), id);
  }

  const data = await prisma.category.update({
    where: { id },
    data: {
      ...(b.name != null ? { name: String(b.name).trim() } : {}),
      ...(nextSlug ? { slug: nextSlug } : {}),
    },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.category.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Category not found" });

  await prisma.category.delete({ where: { id } });
  res.json({ ok: true, message: "Category deleted" });
}

module.exports = { list, get, create, update, remove };
