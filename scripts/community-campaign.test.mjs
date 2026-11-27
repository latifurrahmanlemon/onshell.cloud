import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  campaignId,
  campaignRows,
  campaignStart,
  importCampaign,
  validateCampaign,
} from "./lib/community-campaign.mjs";

const posts = JSON.parse(
  readFileSync(
    new URL("../apps/api/prisma/content/community-100.json", import.meta.url),
    "utf8",
  ),
);
const original = JSON.parse(
  readFileSync(
    new URL("../docs/community-starter-posts.json", import.meta.url),
    "utf8",
  ),
);

describe("one-time community campaign", () => {
  it("has 100 distinct guides with new slugs, ten topics and complete metadata", () => {
    expect(() => validateCampaign(posts)).not.toThrow();
    expect(posts.some((p) => original.some((old) => old.slug === p.slug))).toBe(
      false,
    );
    expect(new Set(posts.map((p) => p.description)).size).toBe(100);
    expect(new Set(posts.map((p) => JSON.stringify(p.sections))).size).toBe(
      100,
    );
    expect(new Set(posts.map((p) => p.category)).size).toBe(10);
    expect(posts.filter((p) => p.category === "Notebook")).toHaveLength(10);
  });
  it("schedules two per Bangladesh day at 09:00 and 21:00 for fifty days", () => {
    const rows = campaignRows(
      posts,
      campaignStart(new Date("2026-10-28T10:00:00Z")),
    );
    const days = new Map();
    for (const p of rows) {
      const local = new Date(
        p.publishedAt.getTime() + 6 * 3600000,
      ).toISOString();
      const date = local.slice(0, 10);
      days.set(date, [...(days.get(date) || []), local.slice(11, 16)]);
    }
    expect(days.size).toBe(50);
    expect(
      [...days.values()].every((times) => times.join(",") === "09:00,21:00"),
    ).toBe(true);
    expect(rows[0].publishedAt.toISOString()).toBe("2026-10-29T03:00:00.000Z");
    expect(rows.at(-1).publishedAt.toISOString()).toBe(
      "2026-12-17T15:00:00.000Z",
    );
  });
  it("rolls a late first import forward without publishing a backlog", () => {
    const now = new Date("2026-11-10T17:59:59Z");
    const start = campaignStart(now);
    expect(start.toISOString()).toBe("2026-11-11T03:00:00.000Z");
    expect(campaignRows(posts, start).every((p) => p.publishedAt > now)).toBe(
      true,
    );
  });
  it("accepts an explicit future morning and rejects invalid or past starts", () => {
    const now = new Date("2026-10-28T00:00:00Z");
    expect(campaignStart(now, "2026-11-01T09:00:00+06:00").toISOString()).toBe(
      "2026-11-01T03:00:00.000Z",
    );
    for (const input of [
      "2026-10-29",
      "2026-10-27T03:00:00Z",
      "2026-11-01T15:00:00Z",
    ])
      expect(() => campaignStart(now, input)).toThrow();
  });
  it("keeps edits and deletions untouched when a campaign is rerun", async () => {
    const tx = {
      communityCampaign: {
        findUnique: vi.fn(async () => ({
          id: campaignId,
          postCount: 100,
          startAt: new Date("2026-10-29T03:00:00Z"),
        })),
        create: vi.fn(),
      },
      communityPost: { createMany: vi.fn(), findFirst: vi.fn() },
    };
    const result = await importCampaign(
      { $transaction: async (fn) => fn(tx) },
      posts,
      new Date("2027-01-01T03:00:00Z"),
    );
    expect(result.imported).toBe(false);
    expect(tx.communityPost.createMany).not.toHaveBeenCalled();
    expect(tx.communityCampaign.create).not.toHaveBeenCalled();
  });
  it("stops on a collision before creating a marker or overwriting content", async () => {
    const tx = {
      communityCampaign: { findUnique: async () => null, create: vi.fn() },
      communityPost: {
        findFirst: async () => ({ slug: posts[0].slug }),
        createMany: vi.fn(),
      },
    };
    await expect(
      importCampaign(
        { $transaction: async (fn) => fn(tx) },
        posts,
        new Date("2026-10-29T03:00:00Z"),
      ),
    ).rejects.toThrow("collides");
    expect(tx.communityCampaign.create).not.toHaveBeenCalled();
    expect(tx.communityPost.createMany).not.toHaveBeenCalled();
  });
  it("imports all rows inside the marker transaction", async () => {
    const tx = {
      communityCampaign: { findUnique: async () => null, create: vi.fn() },
      communityPost: { findFirst: async () => null, createMany: vi.fn() },
    };
    const result = await importCampaign(
      { $transaction: async (fn) => fn(tx) },
      posts,
      new Date("2026-10-29T03:00:00Z"),
    );
    expect(result.imported).toBe(true);
    expect(tx.communityPost.createMany.mock.calls[0][0].data).toHaveLength(100);
    expect(tx.communityCampaign.create.mock.calls[0][0].data.id).toBe(
      campaignId,
    );
  });
});

it("imports the additional November guides immediately with independent identities", async () => {
 const extra = JSON.parse(readFileSync(new URL("../apps/api/prisma/content/community-100-november.json", import.meta.url), "utf8"));
 validateCampaign(extra);
 expect(extra.some(p => posts.some(old => old.slug === p.slug))).toBe(false);
 const now = new Date("2026-11-27T06:00:00Z");
 const options = { immediate: true, campaignId: "onshell-guides-2026-11-immediate-100", idPrefix: "community-nov26" };
 const rows = campaignRows(extra, now, options);
 expect(rows).toHaveLength(100);
 expect(rows.every(p => p.publishedAt.getTime() === now.getTime())).toBe(true);
 expect(rows[0].id).toBe("community-nov26-001");
 const tx = { communityCampaign: { findUnique: vi.fn(async () => ({id: options.campaignId})), create: vi.fn() }, communityPost: { createMany: vi.fn() } };
 expect((await importCampaign({$transaction: async fn => fn(tx)},extra,now,options)).imported).toBe(false);
 expect(tx.communityCampaign.findUnique).toHaveBeenCalledWith({where:{id:options.campaignId}});
 expect(tx.communityPost.createMany).not.toHaveBeenCalled();
});
