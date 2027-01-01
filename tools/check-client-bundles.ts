import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { platformBuild } from "../apps/server/src/platform-build.ts";

// Compare what each packaged host actually reports with the desktop/server
// identity. An optional album imported by a player must never alter either.
const roots = {
  web: "apps/web/dist",
  android: ".data/android/full-www",
  ipad: ".data/ipad/www",
  iphone: ".data/iphone/www",
  mac: ".data/mac/www",
};
const clients = process.argv.slice(2);
assert(clients.length >= 2, "至少指定两个客户端");
let reference: string | undefined;
for (const name of clients) {
  assert(Object.hasOwn(roots, name), name);
  const root = roots[name as keyof typeof roots];
  const { fingerprint, resources, version } = platformBuild(root);
  assert(resources, name + " 素材不完整");
  reference ??= fingerprint;
  assert.equal(fingerprint, reference, name + " 资源或规则与首端不一致");
  if (name !== "web") {
    const host = readFileSync(join(root, "local/page.js"), "utf8");
    assert(host.includes(fingerprint), name + " 仍嵌入旧版平台校验信息");
  }
  const assets = join(root, "assets");
  const scripts = readdirSync(assets)
    .filter((file) => file.endsWith(".js"))
    .map((file) => readFileSync(join(assets, file), "utf8"))
    .join("\n");
  for (const marker of ["dusk-workshop", "terra-collect", "nomad-music-1"])
    assert(scripts.includes(marker), name + " 缺少 " + marker);
  console.log(name, version, resources.files, fingerprint);
}
