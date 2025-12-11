const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

const REVIEW_STATUS = ["PUBLISHED", "HIDDEN"];

async function list(req, res) {
  const productId =
    req.query.productId != null ? toInt(req.query.productId) : NaN;
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;
  const status = req.query.status ? String(req.query.status).toUpperCase() : "";

  const where = {};
  if (Number.isFinite(productId)) where.productId = productId;
  if (Number.isFinite(userId)) where.userId = userId;
  if (status) where.status = status;

  const data = await prisma.review.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { user: true, product: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.review.findUnique({
    where: { id },
    include: { user: true, product: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Review not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * payload: { userId, productId, rating, title?, comment?, photos?, status? }
   * note: unique([userId, productId])
   */
  const b = req.body || {};
  const userId = toInt(b.userId);
  const productId = toInt(b.productId);
  const rating = toInt(b.rating);

  if (!Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId wajib valid" });
  if (!Number.isFinite(productId))
    return res
      .status(400)
      .json({ ok: false, message: "productId wajib valid" });
  if (!Number.isFinite(rating) || rating < 1 || rating > 5)
    return res.status(400).json({ ok: false, message: "rating harus 1..5" });

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user)
    return res.status(400).json({ ok: false, message: "User tidak ditemukan" });

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product)
    return res
      .status(400)
      .json({ ok: false, message: "Product tidak ditemukan" });

  const status = b.status ? String(b.status).toUpperCase() : "PUBLISHED";
  if (!REVIEW_STATUS.includes(status))
    return res.status(400).json({ ok: false, message: "status tidak valid" });

  // prevent duplicate (unique constraint)
  const exists = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (exists)
    return res
      .status(409)
      .json({ ok: false, message: "User sudah review produk ini" });

  const data = await prisma.review.create({
    data: {
      userId,
      productId,
      rating,
      title: b.title == null ? null : String(b.title),
      comment: b.comment == null ? null : String(b.comment),
      photos: b.photos == null ? null : b.photos,
      status,
    },
    include: { user: true, product: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.review.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Review not found" });

  const b = req.body || {};
  const patch = {};

  if (b.rating != null) {
    const r = toInt(b.rating);
    if (!Number.isFinite(r) || r < 1 || r > 5)
      return res.status(400).json({ ok: false, message: "rating harus 1..5" });
    patch.rating = r;
  }
  if (b.title !== undefined)
    patch.title = b.title == null ? null : String(b.title);
  if (b.comment !== undefined)
    patch.comment = b.comment == null ? null : String(b.comment);
  if (b.photos !== undefined) patch.photos = b.photos == null ? null : b.photos;
  if (b.status != null) {
    const s = String(b.status).toUpperCase();
    if (!REVIEW_STATUS.includes(s))
      return res.status(400).json({ ok: false, message: "status tidak valid" });
    patch.status = s;
  }

  const data = await prisma.review.update({
    where: { id },
    data: patch,
    include: { user: true, product: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.review.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Review not found" });

  await prisma.review.delete({ where: { id } });
  res.json({ ok: true, message: "Review deleted" });
}

module.exports = { list, get, create, update, remove };
