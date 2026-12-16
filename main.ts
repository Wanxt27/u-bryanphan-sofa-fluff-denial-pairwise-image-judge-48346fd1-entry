// Sofa Fluff Denial: Pairwise Image Judge
// One original 1024x1024 picture to /output/entry.png: a golden retriever
// sitting proudly in the middle of an exploded sofa cushion's fluff, chin
// up, eyes sideways, one paw raised in denial. The artwork ships in this
// repository as sofa-fluff.png; this program validates it against the gate
// (whole PNG, 1024 by 1024, at most 1 MiB) and copies it to the output.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "sofa-fluff.png";
const MAX_BYTES = 1_048_576; // 1 MiB gate cap
const SIDE = 1024;

function assertGate(bytes: Buffer): void {
  if (bytes.length === 0 || bytes.length > MAX_BYTES) {
    throw new Error(`picture is ${bytes.length} bytes, gate allows 1-${MAX_BYTES}`);
  }
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i++) {
    if (bytes[i] !== signature[i]) {
      throw new Error("picture is not a PNG (bad signature)");
    }
  }
  // IHDR is the first chunk: width and height are big-endian at bytes 16-23.
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== SIDE || height !== SIDE) {
    throw new Error(`picture is ${width}x${height}, gate wants ${SIDE}x${SIDE}`);
  }
  // A whole PNG ends with the IEND chunk; a truncated file must not ship.
  const tail = bytes.subarray(bytes.length - 12);
  if (!tail.includes(Buffer.from("IEND", "ascii"))) {
    throw new Error("picture is truncated (no IEND chunk at the end)");
  }
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(here, SOURCE);
  assertGate(readFileSync(sourcePath));
  if (statSync(sourcePath).size > MAX_BYTES) {
    throw new Error("picture file exceeds the 1 MiB gate cap");
  }
  const dir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.png");
  copyFileSync(sourcePath, target);
  // Read the copy back: the graded file must be byte-identical to the art.
  const shipped = readFileSync(target);
  assertGate(shipped);
  if (!shipped.equals(readFileSync(sourcePath))) {
    throw new Error("copied picture differs from the shipped artwork");
  }
}

main();
