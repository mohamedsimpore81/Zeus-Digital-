import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";

const MAX_FILE = 20 * 1024 * 1024;
const MAX_IMAGE = 5 * 1024 * 1024;
const validKey = /^(files\/[a-f0-9-]{36}\/[a-zA-Z0-9._-]{1,120}|media\/[a-f0-9-]{36}\.webp)$/;
function localPath(key: string) {
  if (!validKey.test(key)) throw new Error("Clé de fichier invalide.");
  const base = process.env.PRIVATE_STORAGE_PATH ? path.resolve(/* turbopackIgnore: true */ process.env.PRIVATE_STORAGE_PATH) : path.join(process.cwd(), "private-uploads");
  return path.join(/* turbopackIgnore: true */ base, ...key.split("/"));
}
function s3() {
  if (!process.env.S3_BUCKET || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) throw new Error("Stockage S3 non configuré.");
  return new S3Client({ region: process.env.S3_REGION || "auto", endpoint: process.env.S3_ENDPOINT || undefined, forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true", credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY } });
}
async function put(key: string, data: Buffer, type: string) {
  if (!validKey.test(key)) throw new Error("Clé de fichier invalide.");
  if (process.env.STORAGE_DRIVER === "s3") {
    await s3().send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key, Body: data, ContentType: type }));
  } else {
    const dest = localPath(key); await mkdir(path.dirname(dest), { recursive: true }); await writeFile(dest, data, { mode: 0o600 });
  }
}
export async function readStored(key: string) {
  if (!validKey.test(key)) throw new Error("Clé de fichier invalide.");
  if (process.env.STORAGE_DRIVER === "s3") {
    const result = await s3().send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key }));
    if (!result.Body) throw new Error("Fichier introuvable.");
    return Buffer.from(await result.Body.transformToByteArray());
  }
  return readFile(localPath(key));
}
export async function savePrivateFile(file: File) {
  if (!file.size || file.size > MAX_FILE) throw new Error("Le fichier doit peser entre 1 octet et 20 Mo.");
  const name = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^\.+/, "").slice(-120) || "fichier";
  const key = `files/${randomUUID()}/${name}`;
  await put(key, Buffer.from(await file.arrayBuffer()), "application/octet-stream");
  return { key, name, size: file.size, mime: "application/octet-stream" };
}
export async function saveImage(file: File) {
  if (!file.size || file.size > MAX_IMAGE) throw new Error("L'image doit peser moins de 5 Mo.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const image = sharp(bytes, { limitInputPixels: 40_000_000 });
  const meta = await image.metadata();
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) throw new Error("Formats acceptés : JPG, PNG et WebP.");
  const output = await image.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  const name = `${randomUUID()}.webp`;
  await put(`media/${name}`, output, "image/webp");
  return `/api/media/${name}`;
}
export function isPrivateFileKey(key: string) { return key.startsWith("files/") && validKey.test(key); }
export function isMediaName(name: string) { return /^[a-f0-9-]{36}\.webp$/.test(name); }
