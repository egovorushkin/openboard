const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, statSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");

const recipe = resolve(__dirname, "../packaging/arch/PKGBUILD");
const work = mkdtempSync(join(tmpdir(), "openboard-package-test-"));
try {
  const srcdir = join(work, "source");
  const pkgdir = join(work, "package");
  const fixtures = [
    ["desktop/target/release/openboard-desktop", "#!/bin/sh\nexit 0\n"],
    ["com.openboard.prototype.desktop", readFileSync(resolve(__dirname, "../packaging/arch/com.openboard.prototype.desktop"))],
    ["site/shared/icons/columns-light.png", readFileSync(resolve(__dirname, "../../site/shared/icons/columns-light.png"))],
    ["LICENSE", readFileSync(resolve(__dirname, "../../LICENSE"))]
  ];
  for (const [path, content] of fixtures) {
    const file = join(srcdir, path);
    mkdirSync(resolve(file, ".."), { recursive: true });
    writeFileSync(file, content);
  }
  execFileSync("bash", ["-euc", 'source "$1"; package', "package-test", recipe], {
    env: { ...process.env, srcdir, pkgdir }, stdio: "pipe"
  });
  const binary = join(pkgdir, "usr/bin/openboard-prototype");
  assert.equal(readFileSync(binary, "utf8"), fixtures[0][1]);
  assert.equal(statSync(binary).mode & 0o777, 0o755);
  for (const [source, destination] of [
    ["com.openboard.prototype.desktop", "usr/share/applications/com.openboard.prototype.desktop"],
    ["site/shared/icons/columns-light.png", "usr/share/icons/hicolor/256x256/apps/openboard-prototype.png"],
    ["LICENSE", "usr/share/licenses/openboard-prototype/LICENSE"]
  ]) {
    assert.deepEqual(readFileSync(join(pkgdir, destination)), readFileSync(join(srcdir, source)));
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
