const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const couponId = req.query.couponId != null ? toInt(req.query.couponId) : NaN;
  const userId = req.query.userId != null ? toInt(req.query.userId) : NaN;
  const orderId = req.query.orderId != null ? toInt(req.query.orderId) : NaN;

  const where = {};
  if (Number.isFinite(couponId)) where.couponId = couponId;
  if (Number.isFinite(userId)) where.userId = userId;
  if (Number.isFinite(orderId)) where.orderId = orderId;

  const data = await prisma.couponRedemption.findMany({
    where,
    orderBy: { usedAt: "desc" },
    include: { coupon: true, user: true, order: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.couponRedemption.findUnique({
    where: { id },
    include: { coupon: true, user: true, order: true },
  });

  if (!data)
    return res
      .status(404)
      .json({ ok: false, message: "CouponRedemption not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * payload: { couponId, userId?, orderId? }  (orderId unique)
   */
  const b = req.body || {};
  const couponId = toInt(b.couponId);
  const userId = b.userId == null ? null : toInt(b.userId);
  const orderId = b.orderId == null ? null : toInt(b.orderId);

  if (!Number.isFinite(couponId))
    return res.status(400).json({ ok: false, message: "couponId wajib valid" });
  if (userId != null && !Number.isFinite(userId))
    return res.status(400).json({ ok: false, message: "userId tidak valid" });
  if (orderId != null && !Number.isFinite(orderId))
    return res.status(400).json({ ok: false, message: "orderId tidak valid" });

  const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });
  if (!coupon)
    return res
      .status(400)
      .json({ ok: false, message: "Coupon tidak ditemukan" });

  if (userId != null) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user)
      return res
        .status(400)
        .json({ ok: false, message: "User tidak ditemukan" });
  }

  if (orderId != null) {
    const ord = await prisma.order.findUnique({ where: { id: orderId } });
    if (!ord)
      return res
        .status(400)
        .json({ ok: false, message: "Order tidak ditemukan" });

    // orderId unique in schema
    const exists = await prisma.couponRedemption.findUnique({
      where: { orderId },
    });
    if (exists)
      return res
        .status(409)
        .json({ ok: false, message: "Order sudah punya couponRedemption" });
  }

  const data = await prisma.couponRedemption.create({
    data: { couponId, userId, orderId },
    include: { coupon: true, user: true, order: true },
  });

  // optional: increment usedCount
  await prisma.coupon
    .update({
      where: { id: couponId },
      data: { usedCount: { increment: 1 } },
    })
    .catch(() => null);

  res.status(201).json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.couponRedemption.findUnique({ where: { id } });
  if (!existing)
    return res
      .status(404)
      .json({ ok: false, message: "CouponRedemption not found" });

  await prisma.couponRedemption.delete({ where: { id } });
  res.json({ ok: true, message: "CouponRedemption deleted" });
}

module.exports = { list, get, create, remove };
