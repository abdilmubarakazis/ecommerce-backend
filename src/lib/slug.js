// src/lib/slug.js
function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Bikin slug unik untuk model yang punya field `slug` + `id`
 *
 * @param {import('@prisma/client').PrismaClient} prisma
 * @param {'category'|'product'} modelName  // prisma[modelName]
 * @param {string} base                    // name atau slug input
 * @param {number=} excludeId              // dipakai saat update
 */
async function ensureUniqueSlug(prisma, modelName, base, excludeId) {
  const raw = slugify(base);
  const root = raw || modelName;

  const whereExact = {
    slug: root,
    ...(Number.isFinite(excludeId) ? { NOT: { id: excludeId } } : {}),
  };

  const hit = await prisma[modelName].findFirst({
    where: whereExact,
    select: { id: true },
  });
  if (!hit) return root;

  const hits = await prisma[modelName].findMany({
    where: {
      OR: [{ slug: root }, { slug: { startsWith: `${root}-` } }],
      ...(Number.isFinite(excludeId) ? { NOT: { id: excludeId } } : {}),
    },
    select: { slug: true },
  });

  let maxN = 1;
  for (const h of hits) {
    const m = String(h.slug).match(new RegExp(`^${root}-(\\d+)$`));
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) maxN = Math.max(maxN, n);
    }
  }

  return `${root}-${maxN + 1}`;
}

module.exports = { slugify, ensureUniqueSlug };
