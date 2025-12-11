const { prisma } = require("../lib/prisma");

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const paymentId =
    req.query.paymentId != null ? toInt(req.query.paymentId) : NaN;

  const where = {};
  if (Number.isFinite(paymentId)) where.paymentId = paymentId;

  const data = await prisma.paymentLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { payment: true },
  });

  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.paymentLog.findUnique({
    where: { id },
    include: { payment: true },
  });

  if (!data)
    return res.status(404).json({ ok: false, message: "PaymentLog not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const paymentId = toInt(b.paymentId);
  const event = (b.event == null ? "" : String(b.event)).trim();
  const payload = b.payload == null ? null : b.payload;

  if (!Number.isFinite(paymentId))
    return res
      .status(400)
      .json({ ok: false, message: "paymentId wajib valid" });
  if (!event)
    return res.status(400).json({ ok: false, message: "event wajib diisi" });

  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment)
    return res
      .status(400)
      .json({ ok: false, message: "Payment tidak ditemukan" });

  const data = await prisma.paymentLog.create({
    data: { paymentId, event, payload },
  });

  res.status(201).json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.paymentLog.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "PaymentLog not found" });

  await prisma.paymentLog.delete({ where: { id } });
  res.json({ ok: true, message: "PaymentLog deleted" });
}

module.exports = { list, get, create, remove };
