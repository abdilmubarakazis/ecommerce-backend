// src/controllers/products.controller.js
const { prisma } = require("../lib/prisma");
const { ensureUniqueSlug } = require("../lib/slug");

const toInt = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

async function list(req, res) {
  const q = (req.query.q || "").toString().trim();
  const isActive =
    req.query.isActive != null ? String(req.query.isActive) : null;
  const categoryId =
    req.query.categoryId != null ? toInt(req.query.categoryId) : NaN;

  const where = {};
  if (q) where.OR = [{ name: { contains: q } }, { slug: { contains: q } }];
  if (isActive != null)
    where.isActive = isActive === "true" || isActive === "1";
  if (Number.isFinite(categoryId)) where.categoryId = categoryId;

  const data = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { category: true, variants: true, productImages: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      variants: true,
      productImages: true,
      reviews: true,
    },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Product not found" });

  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const categoryId = toInt(b.categoryId);

  if (!b.name || b.price == null || !Number.isFinite(categoryId)) {
    return res.status(400).json({
      ok: false,
      message: "name, price, categoryId wajib",
    });
  }

  const baseSlug =
    b.slug != null && String(b.slug).trim() ? String(b.slug) : String(b.name);
  const slug = await ensureUniqueSlug(prisma, "product", baseSlug);

  const data = await prisma.product.create({
    data: {
      name: String(b.name).trim(),
      slug,
      description: b.description ?? null,
      longDescription: b.longDescription ?? null,
      price: toInt(b.price),
      stock: b.stock == null ? null : toInt(b.stock),
      isActive: b.isActive == null ? true : !!b.isActive,
      image: b.image ?? null,
      images: b.images ?? null,
      colors: b.colors ?? null,
      sizes: b.sizes ?? null,
      sizeChartImage: b.sizeChartImage ?? null,
      colorImages: b.colorImages ?? null,
      categoryId,
    },
    include: { category: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.product.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Product not found" });

  const b = req.body || {};

  let nextSlug;
  if (b.slug != null) {
    const s = String(b.slug).trim();
    const base = s ? s : b.name != null ? String(b.name) : exists.name;
    nextSlug = await ensureUniqueSlug(prisma, "product", base, id);
  } else if (b.name != null) {
    nextSlug = await ensureUniqueSlug(prisma, "product", String(b.name), id);
  }

  const data = await prisma.product.update({
    where: { id },
    data: {
      ...(b.name != null ? { name: String(b.name).trim() } : {}),
      ...(nextSlug ? { slug: nextSlug } : {}),
      ...(b.description !== undefined ? { description: b.description } : {}),
      ...(b.longDescription !== undefined
        ? { longDescription: b.longDescription }
        : {}),
      ...(b.price != null ? { price: toInt(b.price) } : {}),
      ...(b.stock !== undefined
        ? { stock: b.stock == null ? null : toInt(b.stock) }
        : {}),
      ...(b.isActive !== undefined ? { isActive: !!b.isActive } : {}),
      ...(b.image !== undefined ? { image: b.image } : {}),
      ...(b.images !== undefined ? { images: b.images } : {}),
      ...(b.colors !== undefined ? { colors: b.colors } : {}),
      ...(b.sizes !== undefined ? { sizes: b.sizes } : {}),
      ...(b.sizeChartImage !== undefined
        ? { sizeChartImage: b.sizeChartImage }
        : {}),
      ...(b.colorImages !== undefined ? { colorImages: b.colorImages } : {}),
      ...(b.categoryId != null ? { categoryId: toInt(b.categoryId) } : {}),
    },
    include: { category: true, variants: true, productImages: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.product.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Product not found" });

  await prisma.product.delete({ where: { id } });
  res.json({ ok: true, message: "Product deleted" });
}

module.exports = { list, get, create, update, remove };
