const { prisma } = require("../lib/prisma");

const toInt = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

async function list(req, res) {
  const wishlistId = toInt(req.query.wishlistId);
  if (!Number.isFinite(wishlistId)) {
    return res
      .status(400)
      .json({ ok: false, message: "wishlistId query wajib valid" });
  }

  const data = await prisma.wishlistItem.findMany({
    where: { wishlistId },
    orderBy: { createdAt: "desc" },
    include: {
      product: true,
      variant: true, // ProductVariant? (nama relasi di schema: `variant`)
      wishlist: true,
    },
  });

  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};

  // boleh kirim via body ATAU query
  const wishlistId = toInt(b.wishlistId ?? req.query.wishlistId);
  const productId = toInt(b.productId);
  const variantId =
    b.variantId === undefined || b.variantId === null
      ? null
      : toInt(b.variantId);

  if (!Number.isFinite(wishlistId)) {
    return res
      .status(400)
      .json({ ok: false, message: "wishlistId wajib valid" });
  }
  if (!Number.isFinite(productId)) {
    return res
      .status(400)
      .json({ ok: false, message: "productId wajib valid" });
  }
  if (variantId !== null && !Number.isFinite(variantId)) {
    return res
      .status(400)
      .json({ ok: false, message: "variantId tidak valid" });
  }

  // pastikan wishlist ada
  const wl = await prisma.wishlist.findUnique({ where: { id: wishlistId } });
  if (!wl)
    return res.status(404).json({ ok: false, message: "Wishlist not found" });

  // pastikan product ada
  const p = await prisma.product.findUnique({ where: { id: productId } });
  if (!p)
    return res.status(404).json({ ok: false, message: "Product not found" });

  // optional: kalau variantId dikirim, pastikan variant ada & milik product tsb
  if (variantId !== null) {
    const v = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!v)
      return res.status(404).json({ ok: false, message: "Variant not found" });
    if (v.productId !== productId) {
      return res
        .status(400)
        .json({
          ok: false,
          message: "variantId bukan milik productId tersebut",
        });
    }
  }

  // karena schema kamu: @@unique([wishlistId, productId, variantId])
  // Prisma "where" untuk unique komposit TIDAK bisa pakai null di variantId,
  // jadi kita handle 2 kasus: variantId null vs ada.
  const exists = await prisma.wishlistItem.findFirst({
    where: {
      wishlistId,
      productId,
      variantId: variantId === null ? null : variantId,
    },
  });

  if (exists) {
    return res
      .status(200)
      .json({ ok: true, data: exists, message: "Already in wishlist" });
  }

  const data = await prisma.wishlistItem.create({
    data: {
      wishlistId,
      productId,
      variantId, // boleh null
    },
    include: { product: true, variant: true, wishlist: true },
  });

  res.status(201).json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id)) {
    return res.status(400).json({ ok: false, message: "Invalid id" });
  }

  const exists = await prisma.wishlistItem.findUnique({ where: { id } });
  if (!exists)
    return res
      .status(404)
      .json({ ok: false, message: "WishlistItem not found" });

  await prisma.wishlistItem.delete({ where: { id } });
  res.json({ ok: true, message: "Wishlist item deleted" });
}

module.exports = { list, create, remove };
