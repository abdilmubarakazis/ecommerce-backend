const { prisma } = require("../lib/prisma");

const toInt = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : NaN);

function genCode() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ORDER-${y}${m}${day}-${rand}`;
}

async function list(req, res) {
  const status = req.query.status
    ? String(req.query.status).toUpperCase()
    : null;
  const q = (req.query.q || "").toString().trim();

  const where = {};
  if (status) where.status = status;
  if (q) where.code = { contains: q };

  const data = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
    },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.order.findUnique({
    where: { id },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
      payment: true,
      shipment: true,
      couponRedemption: { include: { coupon: true } },
    },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Order not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * body:
   * {
   *  userId?: number,
   *  shippingName?, shippingPhone?, shippingAddress?,
   *  items: [{ productId, variantId?, qty }]
   * }
   */
  const b = req.body || {};
  const userId = b.userId == null ? null : toInt(b.userId);

  const itemsRaw = Array.isArray(b.items) ? b.items : [];
  if (!itemsRaw.length)
    return res.status(400).json({ ok: false, message: "items wajib diisi" });

  const items = itemsRaw.map((it) => ({
    productId: toInt(it.productId),
    variantId: it.variantId == null ? null : toInt(it.variantId),
    qty: toInt(it.qty),
  }));

  if (
    items.some(
      (it) =>
        !Number.isFinite(it.productId) ||
        !Number.isFinite(it.qty) ||
        it.qty <= 0
    )
  ) {
    return res
      .status(400)
      .json({ ok: false, message: "Format items tidak valid" });
  }

  // ambil product price dari DB
  const productIds = [...new Set(items.map((x) => x.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, price: true, stock: true },
  });

  if (products.length !== productIds.length) {
    return res
      .status(400)
      .json({ ok: false, message: "Ada productId yang tidak ditemukan" });
  }

  const priceMap = new Map(products.map((p) => [p.id, p.price]));
  const stockMap = new Map(products.map((p) => [p.id, p.stock]));

  // cek stok sederhana (kalau stock null, skip)
  for (const it of items) {
    const stock = stockMap.get(it.productId);
    if (typeof stock === "number" && it.qty > stock) {
      return res
        .status(400)
        .json({
          ok: false,
          message: `Qty melebihi stok productId=${it.productId}`,
        });
    }
  }

  const orderItemsCreate = items.map((it) => ({
    productId: it.productId,
    variantId: it.variantId,
    qty: it.qty,
    price: priceMap.get(it.productId) || 0,
    variant: it.variantId ? { variantId: it.variantId } : null,
  }));

  const total = orderItemsCreate.reduce(
    (sum, it) => sum + it.qty * it.price,
    0
  );

  const created = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        code: genCode(),
        status: "PENDING",
        total,
        ...(Number.isFinite(userId) ? { userId } : {}),
        shippingName: b.shippingName ?? null,
        shippingPhone: b.shippingPhone ?? null,
        shippingAddress: b.shippingAddress ?? null,
        items: { create: orderItemsCreate },
      },
      include: {
        user: true,
        items: { include: { product: true, productVariant: true } },
      },
    });

    // kurangi stok product (opsional)
    for (const it of items) {
      const stock = stockMap.get(it.productId);
      if (typeof stock === "number") {
        await tx.product.update({
          where: { id: it.productId },
          data: { stock: stock - it.qty },
        });
      }
    }

    return order;
  });

  res.status(201).json({ ok: true, data: created });
}

async function updateStatus(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const status = String(req.body?.status || "").toUpperCase();
  const allowed = ["PENDING", "PAID", "SHIPPED", "DONE", "CANCELED"];
  if (!allowed.includes(status))
    return res.status(400).json({ ok: false, message: "Status tidak valid" });

  const exists = await prisma.order.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Order not found" });

  const data = await prisma.order.update({
    where: { id },
    data: { status },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
    },
  });

  res.json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.order.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Order not found" });

  const b = req.body || {};
  const data = await prisma.order.update({
    where: { id },
    data: {
      ...(b.shippingName !== undefined ? { shippingName: b.shippingName } : {}),
      ...(b.shippingPhone !== undefined
        ? { shippingPhone: b.shippingPhone }
        : {}),
      ...(b.shippingAddress !== undefined
        ? { shippingAddress: b.shippingAddress }
        : {}),
    },
    include: {
      user: true,
      items: { include: { product: true, productVariant: true } },
    },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const exists = await prisma.order.findUnique({ where: { id } });
  if (!exists)
    return res.status(404).json({ ok: false, message: "Order not found" });

  await prisma.order.delete({ where: { id } }); // items cascade
  res.json({ ok: true, message: "Order deleted" });
}

module.exports = { list, get, create, update, updateStatus, remove };
