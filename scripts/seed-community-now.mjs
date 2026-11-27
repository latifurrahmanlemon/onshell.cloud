import fs from "node:fs";
import {
  campaignRows,
  
  importCampaign,
  validateCampaign,

} from "./lib/community-campaign.mjs";
// Match the deployment's repo-root .env without printing secrets. Shell env wins.
const envFile = new URL("../.env", import.meta.url);
if (fs.existsSync(envFile))
  for (let line of fs.readFileSync(envFile, "utf8").split("\n")) {
    line = line.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    )
      value = value.slice(1, -1);
    process.env[key] ??= value;
  }
const args = process.argv.slice(2);
if (
  args.some(
    (arg) =>
      arg !== "--apply" && arg !== "--dry-run",
  )
)
  throw new Error(
    "Usage: yarn community:seed:now [--dry-run | --apply]",
  );
if (args.includes("--apply") && args.includes("--dry-run"))
  throw new Error("Choose --apply or --dry-run.");
const posts = JSON.parse(
  fs.readFileSync(
    new URL("../apps/api/prisma/content/community-100-november.json", import.meta.url),
    "utf8",
  ),
);
validateCampaign(posts);
const start = new Date();
const options = { campaignId: "onshell-guides-2026-11-immediate-100", idPrefix: "community-nov26", immediate: true };
const rows = campaignRows(posts, start, options);
const display = (value) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(value);
if (!args.includes("--apply")) {
  console.log(
    JSON.stringify(
      {
        mode: "dry-run",
        campaign: options.campaignId,
        count: rows.length,
        firstBangladesh: display(rows[0].publishedAt),
        lastBangladesh: display(rows.at(-1).publishedAt),
        schedule: "Immediate publication: all 100 posts, no schedule",
        apply: "yarn community:seed:now --apply",
      },
      null,
      2,
    ),
  );
} else {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const result = await importCampaign(prisma, posts, start, options);
    console.log(
      JSON.stringify(
        {
          ...result,
          message: result.imported
            ? "100 guides imported. Manage them in Admin > Community."
            : "Campaign already imported. Existing edits, schedules and deletions were preserved.",
        },
        null,
        2,
      ),
    );
  } catch (error) {
    if (error?.code === "P2002")
      console.error(
        "Campaign import conflicted with another import. Retry; no existing content was overwritten.",
      );
    else
      console.error(
        error instanceof Error ? error.message : "Campaign import failed.",
      );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
