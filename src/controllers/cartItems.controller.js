const { prisma } = require("../lib/prisma");

const toInt = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

async function list(req, res) {
  const cartId = req.query.cartId != null ? toInt(req.query.cartId) : NaN;
  const where = {};
  if (Number.isFinite(cartId)) where.cartId = cartId;

  const data = await prisma.cartItem.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { product: true, productVariant: true, cart: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.cartItem.findUnique({
    where: { id },
    include: { product: true, productVariant: true, cart: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "CartItem not found" });

  res.json({ ok: true, data });
}

/**
 * POST /cart-items
 * body: { cartId, productId, variantId?, qty?, variant? }
 *
 * Behavior:
 * - kalau item (cartId+productId+variantId) sudah ada => qty ditambah (increment)
 * - kalau belum ada => create
 *
 * NOTE: Prisma upsert tidak bisa jika variantId = null pada composite unique.
 */
async function create(req, res) {
  const b = req.body || {};
  const cartId = toInt(b.cartId);
  const productId = toInt(b.productId);

  // variantId boleh null
  const variantIdRaw = b.variantId;
  const variantId =
    variantIdRaw === null || variantIdRaw === undefined || variantIdRaw === ""
      ? null
      : toInt(variantIdRaw);

  const qty = b.qty == null ? 1 : toInt(b.qty);

  if (
    !Number.isFinite(cartId) ||
    !Number.isFinite(productId) ||
    !Number.isFinite(qty) ||
    qty <= 0
  ) {
    return res.status(400).json({
      ok: false,
      message: "cartId, productId wajib dan qty harus > 0",
    });
  }
  if (variantId !== null && !Number.isFinite(variantId)) {
    return res.status(400).json({ ok: false, message: "variantId invalid" });
  }

  // optional: validasi cart & product exist
  const [cart, product] = await Promise.all([
    prisma.cart.findUnique({ where: { id: cartId } }),
    prisma.product.findUnique({ where: { id: productId } }),
  ]);
  if (!cart)
    return res.status(400).json({ ok: false, message: "Cart not found" });
  if (!product)
    return res.status(400).json({ ok: false, message: "Product not found" });

  if (variantId != null) {
    const v = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!v)
      return res
        .status(400)
        .json({ ok: false, message: "ProductVariant not found" });
  }

  // ✅ CASE A: variantId ada => aman pakai upsert (composite unique non-null)
  if (variantId !== null) {
    const data = await prisma.cartItem.upsert({
      where: {
        cartId_productId_variantId: {
          cartId,
          productId,
          variantId, // non-null
        },
      },
      update: {
        qty: { increment: qty },
        ...(b.variant !== undefined ? { variant: b.variant } : {}),
      },
      create: {
        cartId,
        productId,
        variantId,
        qty,
        variant: b.variant ?? null,
      },
      include: { product: true, productVariant: true },
    });

    return res.status(201).json({ ok: true, data });
  }

  // ✅ CASE B: variantId null => jangan upsert, pakai findFirst -> update/create
  const data = await prisma.$transaction(async (tx) => {
    const existing = await tx.cartItem.findFirst({
      where: { cartId, productId, variantId: null },
      select: { id: true, qty: true },
    });

    if (existing) {
      return tx.cartItem.update({
        where: { id: existing.id },
        data: {
          qty: existing.qty + qty,
          ...(b.variant !== undefined ? { variant: b.variant } : {}),
        },
        include: { product: true, productVariant: true },
      });
    }

    return tx.cartItem.create({
      data: {
        cartId,
        productId,
        variantId: null,
        qty,
        variant: b.variant ?? null,
      },
      include: { product: true, productVariant: true },
    });
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.cartItem.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "CartItem not found" });

  const b = req.body || {};
  const data = await prisma.cartItem.update({
    where: { id },
    data: {
      ...(b.qty != null ? { qty: Math.max(1, toInt(b.qty)) } : {}),
      ...(b.variant !== undefined ? { variant: b.variant } : {}),
      ...(b.variantId !== undefined
        ? {
            variantId:
              b.variantId === null || b.variantId === ""
                ? null
                : toInt(b.variantId),
          }
        : {}),
    },
    include: { product: true, productVariant: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.cartItem.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "CartItem not found" });

  await prisma.cartItem.delete({ where: { id } });
  res.json({ ok: true, message: "CartItem deleted" });
}

module.exports = { list, get, create, update, remove };
