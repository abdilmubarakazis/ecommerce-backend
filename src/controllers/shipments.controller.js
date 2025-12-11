const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

const ALLOWED_STATUS = [
  "PENDING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "RETURNED",
  "CANCELED",
];

async function list(req, res) {
  const status = req.query.status ? String(req.query.status).toUpperCase() : "";
  const orderId = req.query.orderId != null ? toInt(req.query.orderId) : NaN;

  const where = {};
  if (status) where.status = status;
  if (Number.isFinite(orderId)) where.orderId = orderId;

  const data = await prisma.shipment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { order: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.shipment.findUnique({
    where: { id },
    include: { order: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Shipment not found" });

  res.json({ ok: true, data });
}

async function getByOrder(req, res) {
  const orderId = toInt(req.params.orderId);
  if (!Number.isFinite(orderId))
    return res.status(400).json({ ok: false, message: "Invalid orderId" });

  const data = await prisma.shipment.findUnique({
    where: { orderId },
    include: { order: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Shipment not found" });

  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * payload minimal:
   * {
   *   orderId: number,
   *   courier?: string,
   *   service?: string,
   *   trackingNo?: string,
   *   shippingFee?: number,
   *   status?: ShipmentStatus
   * }
   */
  const b = req.body || {};
  const orderId = toInt(b.orderId);
  if (!Number.isFinite(orderId))
    return res.status(400).json({ ok: false, message: "orderId wajib valid" });

  // pastikan order ada
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order)
    return res
      .status(400)
      .json({ ok: false, message: "Order tidak ditemukan" });

  // pastikan 1 order cuma 1 shipment
  const existing = await prisma.shipment.findUnique({ where: { orderId } });
  if (existing)
    return res
      .status(409)
      .json({ ok: false, message: "Shipment untuk order ini sudah ada" });

  const status = b.status ? String(b.status).toUpperCase() : "PENDING";
  if (!ALLOWED_STATUS.includes(status)) {
    return res.status(400).json({ ok: false, message: "Status tidak valid" });
  }

  const data = await prisma.shipment.create({
    data: {
      orderId,
      status,
      courier: b.courier == null ? null : String(b.courier),
      service: b.service == null ? null : String(b.service),
      trackingNo: b.trackingNo == null ? null : String(b.trackingNo),
      shippingFee:
        b.shippingFee == null ? 0 : Math.max(0, toInt(b.shippingFee) || 0),
      shippedAt: status === "SHIPPED" ? new Date() : null,
      deliveredAt: status === "DELIVERED" ? new Date() : null,
    },
    include: { order: true },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.shipment.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Shipment not found" });

  const b = req.body || {};
  const nextStatus = b.status ? String(b.status).toUpperCase() : undefined;
  if (nextStatus && !ALLOWED_STATUS.includes(nextStatus)) {
    return res.status(400).json({ ok: false, message: "Status tidak valid" });
  }

  const patch = {
    ...(nextStatus ? { status: nextStatus } : {}),
    ...(b.courier !== undefined
      ? { courier: b.courier == null ? null : String(b.courier) }
      : {}),
    ...(b.service !== undefined
      ? { service: b.service == null ? null : String(b.service) }
      : {}),
    ...(b.trackingNo !== undefined
      ? { trackingNo: b.trackingNo == null ? null : String(b.trackingNo) }
      : {}),
    ...(b.shippingFee !== undefined
      ? { shippingFee: Math.max(0, toInt(b.shippingFee) || 0) }
      : {}),
  };

  // auto timestamp
  if (nextStatus === "SHIPPED" && !existing.shippedAt)
    patch.shippedAt = new Date();
  if (nextStatus === "DELIVERED" && !existing.deliveredAt)
    patch.deliveredAt = new Date();

  const data = await prisma.shipment.update({
    where: { id },
    data: patch,
    include: { order: true },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.shipment.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Shipment not found" });

  await prisma.shipment.delete({ where: { id } });
  res.json({ ok: true, message: "Shipment deleted" });
}

module.exports = { list, get, getByOrder, create, update, remove };
