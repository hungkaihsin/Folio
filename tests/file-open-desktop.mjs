import { _electron as electron } from "playwright";
import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { PDFDocument, Font } from "mupdf";

const exec = promisify(execFile);
const binary = path.resolve(process.argv[2]);
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "Pageline shell open "));
const profile = `--user-data-dir=${path.join(tmp, "profile")}`;
const first = path.join(tmp, "第一份 PDF.pdf");
const next = path.join(tmp, "Second PDF.pdf");
let app;
try {
  for (const file of [first, next]) {
    const doc = new PDFDocument();
    const font = new Font("Helvetica");
    doc.insertPage(
      -1,
      doc.addPage(
        [0, 0, 500, 700],
        0,
        { Font: { F: doc.addSimpleFont(font) } },
        "BT /F 18 Tf 60 600 Td (Shell opened this PDF.) Tj ET",
      ),
    );
    if (file === next) {
      const now = new Date();
      const entry = doc.addEmbeddedFile(
        "test-data.bin",
        "application/octet-stream",
        randomBytes(9 * 1024 * 1024),
        now,
        now,
      );
      doc.insertEmbeddedFile("test-data.bin", entry);
    }
    const data = doc.saveToBuffer("");
    try {
      await fs.writeFile(file, data.asUint8Array());
    } finally {
      data.destroy();
      font.destroy();
      doc.destroy();
    }
  }
  if (
    process.platform === "win32" &&
    process.env.FOLIO_INSTALLER_TEST === "1"
  ) {
    const { stdout } = await exec("reg.exe", [
      "query",
      "HKCU\\Software\\Classes\\Pageline.PDF\\shell\\open\\command",
      "/ve",
    ]);
    assert.ok(stdout.toLowerCase().includes('pageline.exe" "%1"'));
    const association = await exec("reg.exe", [
      "query",
      "HKCU\\Software\\RegisteredApplications",
      "/v",
      "Pageline",
    ]);
    assert.match(association.stdout, /Software\\Pageline\\Capabilities/);
  }
  app = await electron.launch({
    executablePath: binary,
    cwd: tmp,
    args: [profile, first],
    timeout: 60000,
  });
  const page = await app.firstWindow();
  await expect(
    page.getByText(path.basename(first), { exact: true }),
  ).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Edit text", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Edit line: Shell opened this PDF.",
      exact: true,
    })
    .click();
  await page.getByLabel("Replacement text").fill("Keep this unsaved edit.");
  await page.getByRole("button", { name: "Apply change" }).click();
  await expect(
    page.getByRole("button", { name: "Edit line: Keep this unsaved edit." }),
  ).toBeVisible();
  async function openFromSystem() {
    if (process.platform === "darwin") {
      await exec("/usr/bin/open", [
        "-a",
        path.resolve(binary, "../../.."),
        next,
      ]);
    } else {
      const child = spawn(binary, [profile, next], {
        cwd: tmp,
        stdio: "ignore",
      });
      await new Promise((resolve, reject) => {
        child.on("error", reject);
        child.on("exit", (code) =>
          code === 0
            ? resolve()
            : reject(new Error(`Second instance exited ${code}`)),
        );
      });
    }
  }
  await openFromSystem();
  const discard = page.getByRole("dialog", {
    name: "Discard unsaved changes?",
  });
  await expect(discard).toBeVisible({ timeout: 20000 });
  await discard
    .getByRole("button", { name: "Cancel", exact: true })
    .first()
    .click();
  await expect(
    page.getByText(path.basename(first), { exact: true }),
  ).toBeVisible();
  await openFromSystem();
  await expect(discard).toBeVisible();
  await discard
    .getByRole("button", { name: "Discard changes", exact: true })
    .click();
  await expect(
    page.getByText(path.basename(next), { exact: true }),
  ).toBeVisible({ timeout: 20000 });
  const saved = path.join(tmp, "Saved large PDF.pdf");
  await app.evaluate(({ dialog }, target) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: target });
  }, saved);
  await page.getByRole("button", { name: "Save copy", exact: true }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Your edited copy has been saved." }),
  ).toBeVisible({ timeout: 30000 });
  const copy = new PDFDocument(new Uint8Array(await fs.readFile(saved)));
  try {
    const embedded = copy.getEmbeddedFileContents(
      copy.getEmbeddedFiles()["test-data.bin"],
    );
    assert.equal(embedded?.asUint8Array().length, 9 * 1024 * 1024);
    embedded?.destroy();
  } finally {
    copy.destroy();
  }
  console.log(
    "Packaged PDF opening passed for cold start, running instance, Unicode paths, unsaved changes and a multi-chunk save.",
  );
} finally {
  if (app) {
    await app
      .evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().forEach((window) => window.destroy()),
      )
      .catch(() => {});
    await app.close().catch(() => {});
  }
  await fs.rm(tmp, { recursive: true, force: true });
}
