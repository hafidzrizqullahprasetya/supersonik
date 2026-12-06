import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  detectMediaSignature,
  resolveSafeMediaFile,
  verifyExistingRegularMediaFile,
} from "../utils/media-security.js";

describe("media security", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("detects valid image and audio signatures", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    expect(detectMediaSignature(png)).toEqual({
      category: "image",
      ext: ".png",
      mime: "image/png",
    });

    const mp3 = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectMediaSignature(mp3)).toEqual({
      category: "audio",
      ext: ".mp3",
      mime: "audio/mpeg",
    });

    const wav = new TextEncoder().encode("RIFF\x24\x00\x00\x00WAVEfmt ");
    expect(detectMediaSignature(wav)).toEqual({
      category: "audio",
      ext: ".wav",
      mime: "audio/wav",
    });
  });

  it("rejects HTML, SVG, and arbitrary script payloads", () => {
    const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(detectMediaSignature(html)).toBeNull();
    expect(detectMediaSignature(svg)).toBeNull();
  });

  it("blocks path traversal and escaping symlinks", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "civilion-media-"));
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), "civilion-outside-"));
    tempDirs.push(root, outside);

    expect(resolveSafeMediaFile(root, "../etc/passwd")).toBeNull();
    expect(resolveSafeMediaFile(root, "audio/../../secret.txt")).toBeNull();
    expect(resolveSafeMediaFile(root, "audio\\file.mp3")).toBeNull();

    const outsideFile = path.join(outside, "secret.mp3");
    fs.writeFileSync(outsideFile, "secret");
    fs.mkdirSync(path.join(root, "audio"), { recursive: true });
    const symlinkPath = path.join(root, "audio", "escape.mp3");
    fs.symlinkSync(outsideFile, symlinkPath);

    const resolved = resolveSafeMediaFile(root, "audio/escape.mp3");
    expect(resolved).not.toBeNull();
    if (!resolved) throw new Error("Expected resolved path");
    expect(verifyExistingRegularMediaFile(root, resolved)).toBeNull();
  });
});
