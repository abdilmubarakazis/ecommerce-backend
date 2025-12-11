const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

const PAYMENT_PROVIDERS = ["MIDTRANS", "MANUAL", "OTHER"];
const PAYMENT_STATUS = ["PENDING", "PAID", "FAILED", "EXPIRED", "REFUNDED"];

async function list(req, res) {
  const status = req.query.status ? String(req.query.status).toUpperCase() : "";
  const provider = req.query.provider
    ? String(req.query.provider).toUpperCase()
    : "";
  const orderId = req.query.orderId != null ? toInt(req.query.orderId) : NaN;

  const where = {};
  if (status) where.status = status;
  if (provider) where.provider = provider;
  if (Number.isFinite(orderId)) where.orderId = orderId;

  const data = await prisma.payment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { order: true, logs: { orderBy: { createdAt: "desc" } } },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.payment.findUnique({
    where: { id },
    include: { order: true, logs: { orderBy: { createdAt: "desc" } } },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Payment not found" });

  res.json({ ok: true, data });
}

async function getByOrder(req, res) {
  const orderId = toInt(req.params.orderId);
  if (!Number.isFinite(orderId))
    return res.status(400).json({ ok: false, message: "Invalid orderId" });

  const data = await prisma.payment.findUnique({
    where: { orderId },
    include: { order: true, logs: { orderBy: { createdAt: "desc" } } },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "Payment not found" });

  res.json({ ok: true, data });
}

async function create(req, res) {
  /**
   * payload minimal:
   * {
   *   orderId: number,
   *   provider?: "MIDTRANS"|"MANUAL"|"OTHER",
   *   amount?: number, // default dari order.total
   *   snapToken?: string,
   *   redirectUrl?: string,
   *   transactionId?: string,
   *   rawResponse?: object
   * }
   */
  const b = req.body || {};
  const orderId = toInt(b.orderId);
  if (!Number.isFinite(orderId))
    return res.status(400).json({ ok: false, message: "orderId wajib valid" });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order)
    return res
      .status(400)
      .json({ ok: false, message: "Order tidak ditemukan" });

  // 1 order cuma 1 payment
  const existing = await prisma.payment.findUnique({ where: { orderId } });
  if (existing)
    return res
      .status(409)
      .json({ ok: false, message: "Payment untuk order ini sudah ada" });

  const provider = b.provider ? String(b.provider).toUpperCase() : "MIDTRANS";
  if (!PAYMENT_PROVIDERS.includes(provider)) {
    return res.status(400).json({ ok: false, message: "Provider tidak valid" });
  }

  const amount =
    b.amount == null ? order.total : Math.max(0, toInt(b.amount) || 0);

  const data = await prisma.payment.create({
    data: {
      orderId,
      provider,
      status: "PENDING",
      amount,
      snapToken: b.snapToken == null ? null : String(b.snapToken),
      redirectUrl: b.redirectUrl == null ? null : String(b.redirectUrl),
      transactionId: b.transactionId == null ? null : String(b.transactionId),
      rawResponse: b.rawResponse == null ? null : b.rawResponse,
    },
    include: { order: true, logs: true },
  });

  // optional: log create
  await prisma.paymentLog.create({
    data: {
      paymentId: data.id,
      event: "create",
      payload: b.rawResponse == null ? null : b.rawResponse,
    },
  });

  const withLogs = await prisma.payment.findUnique({
    where: { id: data.id },
    include: { order: true, logs: { orderBy: { createdAt: "desc" } } },
  });

  res.status(201).json({ ok: true, data: withLogs });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.payment.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Payment not found" });

  const b = req.body || {};
  const patch = {};

  if (b.status != null) {
    const status = String(b.status).toUpperCase();
    if (!PAYMENT_STATUS.includes(status)) {
      return res.status(400).json({ ok: false, message: "Status tidak valid" });
    }
    patch.status = status;
    if (status === "PAID") patch.paidAt = new Date();
  }

  if (b.provider != null) {
    const provider = String(b.provider).toUpperCase();
    if (!PAYMENT_PROVIDERS.includes(provider)) {
      return res
        .status(400)
        .json({ ok: false, message: "Provider tidak valid" });
    }
    patch.provider = provider;
  }

  if (b.amount != null) patch.amount = Math.max(0, toInt(b.amount) || 0);
  if (b.snapToken !== undefined)
    patch.snapToken = b.snapToken == null ? null : String(b.snapToken);
  if (b.redirectUrl !== undefined)
    patch.redirectUrl = b.redirectUrl == null ? null : String(b.redirectUrl);
  if (b.transactionId !== undefined)
    patch.transactionId =
      b.transactionId == null ? null : String(b.transactionId);
  if (b.rawResponse !== undefined)
    patch.rawResponse = b.rawResponse == null ? null : b.rawResponse;

  const data = await prisma.payment.update({
    where: { id },
    data: patch,
    include: { order: true, logs: { orderBy: { createdAt: "desc" } } },
  });

  // optional: log update
  await prisma.paymentLog.create({
    data: {
      paymentId: id,
      event: "update",
      payload: { patch },
    },
  });

  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.payment.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Payment not found" });

  // logs cascade? aman untuk jaga-jaga
  await prisma.paymentLog
    .deleteMany({ where: { paymentId: id } })
    .catch(() => null);
  await prisma.payment.delete({ where: { id } });

  res.json({ ok: true, message: "Payment deleted" });
}

async function listLogs(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const pay = await prisma.payment.findUnique({ where: { id } });
  if (!pay)
    return res.status(404).json({ ok: false, message: "Payment not found" });

  const data = await prisma.paymentLog.findMany({
    where: { paymentId: id },
    orderBy: { createdAt: "desc" },
  });

  res.json({ ok: true, data });
}

async function createLog(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const pay = await prisma.payment.findUnique({ where: { id } });
  if (!pay)
    return res.status(404).json({ ok: false, message: "Payment not found" });

  const b = req.body || {};
  const event = (b.event == null ? "" : String(b.event)).trim();
  if (!event)
    return res.status(400).json({ ok: false, message: "event wajib diisi" });

  const data = await prisma.paymentLog.create({
    data: {
      paymentId: id,
      event,
      payload: b.payload == null ? null : b.payload,
    },
  });

  res.status(201).json({ ok: true, data });
}

module.exports = {
  list,
  get,
  getByOrder,
  create,
  update,
  remove,
  listLogs,
  createLog,
};
