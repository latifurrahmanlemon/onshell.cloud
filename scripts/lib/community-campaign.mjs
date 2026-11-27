export const campaignId = "onshell-guides-2026-10-100";
export const plannedStart = "2026-10-29T03:00:00.000Z";
/** Default to the planned launch, or the next 09:00 Bangladesh morning on late import. */
export function campaignStart(now = new Date(), override) {
  if (override) {
    if (
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
        override,
      ) ||
      !Number.isFinite(Date.parse(override))
    )
      throw new Error("--start must be an ISO timestamp with a timezone.");
    const date = new Date(override);
    if (date <= now)
      throw new Error(
        "Choose a future --start date to avoid publishing a backlog immediately.",
      );
    if (
      date.getUTCHours() !== 3 ||
      date.getUTCMinutes() ||
      date.getUTCSeconds() ||
      date.getUTCMilliseconds()
    )
      throw new Error("--start must be 09:00 Bangladesh time (03:00 UTC).");
    return date;
  }
  if (now.getTime() < Date.parse(plannedStart)) return new Date(plannedStart);
  const local = new Date(now.getTime() + 6 * 3600000);
  return new Date(
    Date.UTC(
      local.getUTCFullYear(),
      local.getUTCMonth(),
      local.getUTCDate() + 1,
      3,
    ),
  );
}
export function validateCampaign(posts) {
  if (!Array.isArray(posts) || posts.length !== 100)
    throw new Error("The campaign must contain exactly 100 guides.");
  const slugs = new Set();
  const titles = new Set();
  for (const p of posts) {
    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) ||
      p.slug.length > 150 ||
      slugs.has(p.slug)
    )
      throw new Error(`Invalid or duplicate slug: ${p.slug}`);
    slugs.add(p.slug);
    if (!p.title || p.title.length > 180 || titles.has(p.title))
      throw new Error(`Invalid or duplicate title: ${p.slug}`);
    titles.add(p.title);
    for (const field of [
      "description",
      "answer",
      "category",
      "primaryKeyword",
      "seoTitle",
      "seoDescription",
    ])
      if (typeof p[field] !== "string" || !p[field].trim())
        throw new Error(`Missing ${field}: ${p.slug}`);
    if (
      p.description.length > 350 ||
      p.seoDescription.length > 350 ||
      p.seoTitle.length > 180
    )
      throw new Error(`Metadata too long: ${p.slug}`);
    if (!/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(p.productLink))
      throw new Error(`Invalid product link: ${p.slug}`);
    if (!Array.isArray(p.sections) || p.sections.length < 4)
      throw new Error(`At least four sections required: ${p.slug}`);
    for (const section of p.sections)
      if (
        !section.heading ||
        !section.paragraphs?.length ||
        section.paragraphs.some((v) => typeof v !== "string" || !v.trim())
      )
        throw new Error(`Empty section: ${p.slug}`);
    const prose = [p.answer, ...p.sections.flatMap((s) => s.paragraphs)].join(
      " ",
    );
    if (prose.split(/\s+/).length < 200)
      throw new Error(`Guide needs substantive prose: ${p.slug}`);
    if (
      !Array.isArray(p.checklist) ||
      p.checklist.length < 3 ||
      p.checklist.some((v) => !v.trim())
    )
      throw new Error(`Missing practical checklist: ${p.slug}`);
  }
}
export function campaignRows(posts, start, options = {}) {
  validateCampaign(posts);
  return posts.map((post, index) => ({
    id: `${options.idPrefix ?? "community-oct26"}-${String(index + 1).padStart(3, "0")}`,
    slug: post.slug,
    title: post.title,
    category: post.category,
    description: post.description,
    answer: post.answer,
    sections: post.sections,
    checklist: post.checklist,
    productLink: post.productLink,
    authorName: "Onshell",
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    coverImage: null,
    coverAlt: "",
    status: "PUBLISHED",
    publishedAt: new Date(start.getTime() + (options.immediate ? 0 : index * 12 * 3600000)),
  }));
}
export async function importCampaign(prisma, posts, start, options = {}) {
  const importId = options.campaignId ?? campaignId;
  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.communityCampaign.findUnique({
        where: { id: importId },
      });
      if (existing) return { imported: false, ...existing };
      const rows = campaignRows(posts, start, options);
      const collision = await tx.communityPost.findFirst({
        where: {
          OR: [
            { slug: { in: rows.map((p) => p.slug) } },
            { id: { in: rows.map((p) => p.id) } },
          ],
        },
        select: { slug: true },
      });
      if (collision)
        throw new Error(
          `Existing post collides with campaign slug ${collision.slug}. Import stopped without changes.`,
        );
      await tx.communityCampaign.create({
        data: { id: importId, startAt: start, postCount: rows.length },
      });
      await tx.communityPost.createMany({ data: rows });
      return {
        imported: true,
        id: importId,
        startAt: start,
        postCount: rows.length,
      };
    },
    { timeout: 30000 },
  );
}
