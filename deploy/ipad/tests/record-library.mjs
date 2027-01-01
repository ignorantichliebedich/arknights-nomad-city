import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
import { isolated, launch, origin } from "./browser.mjs";

// Build one in-memory album from the operator's own music. Never commit media.
const [track] = JSON.parse(readFileSync("assets/music-manifest.json", "utf8"));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const mp3 = readFileSync(track.path);
const album = strToU8(
  JSON.stringify({
    format: "nomad-music-1",
    id: "voyage",
    title: "拓荒试播",
    version: 1,
    tracks: [
      {
        id: "test",
        title: "试播曲",
        seconds: track.durationSeconds,
        audio: digest(mp3),
      },
    ],
  }),
);
const data = Buffer.from(
  zipSync(
    {
      ["album-" + digest(album) + ".json"]: album,
      [digest(mp3) + ".mp3"]: mp3,
    },
    { level: 0 },
  ),
);

const browser = await launch();
try {
  for (const client of ["ipad", "iphone", "mac"]) {
    const phone = client === "iphone";
    const lab = await isolated(
      browser,
      "records",
      phone,
      resolve(".data", client, "www"),
      client !== "mac",
    );
    const { page } = lab;
    try {
      if (phone) await page.setViewportSize({ width: 750, height: 382 });
      await lab.context.setOffline(true);
      await page.goto(origin);
      const library = page.locator(".terra");
      const open = async () => {
        await lab.ready();
        await page
          .getByRole("button", { name: "声音设置", exact: true })
          .first()
          .click();
        await page.locator(".terra-open").click();
        await expect(library.locator(".terra-collect")).toHaveAttribute(
          "href",
          /^https:\/\/github\.com\/.+\/releases$/,
        );
      };
      await open();
      await library
        .locator("input[type=file]")
        .setInputFiles({
          name: "album.zip",
          mimeType: "application/zip",
          buffer: data,
        });
      await expect(library.getByRole("status")).toContainText("已导入", {
        timeout: 15000,
      });
      await page.reload();
      await open();
      await library.getByRole("button", { name: /拓荒试播/ }).click();
      await expect(library.locator(".terra-song")).toContainText("试播曲");
      expect(lab.blocked).toEqual([]);
      expect(lab.errors).toEqual([]);
      console.log(
        "PASS",
        client,
        "offline music import, reload and release link",
      );
    } finally {
      await lab.close();
    }
  }
} finally {
  await browser.close();
}
