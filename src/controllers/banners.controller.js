const { prisma } = require("../lib/prisma");
const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

async function list(req, res) {
  const isActive = req.query.isActive;
  const data = await prisma.banner.findMany({
    where:
      isActive === "true"
        ? { isActive: true }
        : isActive === "false"
        ? { isActive: false }
        : {},
    orderBy: [{ sort: "asc" }, { updatedAt: "desc" }],
  });
  res.json({ ok: true, data });
}

async function get(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const data = await prisma.banner.findUnique({ where: { id } });
  if (!data)
    return res.status(404).json({ ok: false, message: "Banner not found" });
  res.json({ ok: true, data });
}

async function create(req, res) {
  const b = req.body || {};
  const title = (b.title == null ? "" : String(b.title)).trim();
  const image = (b.image == null ? "" : String(b.image)).trim();
  if (!title)
    return res.status(400).json({ ok: false, message: "title wajib" });
  if (!image)
    return res.status(400).json({ ok: false, message: "image wajib" });

  const data = await prisma.banner.create({
    data: {
      title,
      image,
      desc: b.desc == null ? null : String(b.desc),
      cta: b.cta == null ? null : String(b.cta),
      href: b.href == null ? null : String(b.href),
      isActive: b.isActive == null ? true : !!b.isActive,
      sort: b.sort == null ? 0 : toInt(b.sort) || 0,
    },
  });

  res.status(201).json({ ok: true, data });
}

async function update(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Banner not found" });

  const b = req.body || {};
  const patch = {};
  if (b.title != null) patch.title = String(b.title).trim();
  if (b.image != null) patch.image = String(b.image).trim();
  if (b.desc !== undefined) patch.desc = b.desc == null ? null : String(b.desc);
  if (b.cta !== undefined) patch.cta = b.cta == null ? null : String(b.cta);
  if (b.href !== undefined) patch.href = b.href == null ? null : String(b.href);
  if (b.isActive !== undefined) patch.isActive = !!b.isActive;
  if (b.sort !== undefined)
    patch.sort = b.sort == null ? 0 : toInt(b.sort) || 0;

  const data = await prisma.banner.update({ where: { id }, data: patch });
  res.json({ ok: true, data });
}

async function remove(req, res) {
  const id = toInt(req.params.id);
  if (!Number.isFinite(id))
    return res.status(400).json({ ok: false, message: "Invalid id" });

  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing)
    return res.status(404).json({ ok: false, message: "Banner not found" });

  await prisma.banner.delete({ where: { id } });
  res.json({ ok: true, message: "Banner deleted" });
}

module.exports = { list, get, create, update, remove };
