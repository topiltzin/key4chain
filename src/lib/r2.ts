import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./env";
import { r2Endpoint } from "./r2-endpoint";

const UPLOAD_URL_SECONDS = 300;

let shared: S3Client | undefined;

function client(): S3Client {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = env("r2");
  shared ??= new S3Client({
    region: "auto",
    endpoint: r2Endpoint(R2_ACCOUNT_ID, env("r2").R2_URL),
    forcePathStyle: true,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    // R2 rejects the SDK's default extra checksums on presigned uploads.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  return shared;
}

function object(name: string) {
  return { Bucket: env("r2").R2_BUCKET, Key: name };
}

export function presignPut(name: string): Promise<string> {
  const command = new PutObjectCommand({ ...object(name), ContentType: "image/jpeg" });
  return getSignedUrl(client(), command, {
    expiresIn: UPLOAD_URL_SECONDS,
    signableHeaders: new Set(["content-type"]),
  });
}

export async function headObject(name: string): Promise<{ type?: string; size?: number } | null> {
  try {
    const head = await client().send(new HeadObjectCommand(object(name)));
    return { type: head.ContentType, size: head.ContentLength };
  } catch (error) {
    if (error instanceof Error && error.name === "NotFound") return null;
    throw error;
  }
}

/** The object's bytes, or null when there is no such object. */
export async function getImage(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const found = await client().send(new GetObjectCommand(object(name)));
    return found.Body ? new Uint8Array(await found.Body.transformToByteArray()) : null;
  } catch (error) {
    if (error instanceof Error && error.name === "NoSuchKey") return null;
    throw error;
  }
}

export async function putImage(name: string, body: Uint8Array): Promise<void> {
  await client().send(
    new PutObjectCommand({ ...object(name), Body: body, ContentType: "image/jpeg" }),
  );
}

export async function deleteObject(name: string): Promise<void> {
  await client().send(new DeleteObjectCommand(object(name)));
}

export async function purgeCache(urls: string[]): Promise<void> {
  const { CLOUDFLARE_ZONE_ID, CLOUDFLARE_API_TOKEN } = env("cachePurge");
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/zones/${CLOUDFLARE_ZONE_ID}/purge_cache`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ files: urls }),
    },
  );
  if (!response.ok) {
    throw new Error(`Cloudflare cache purge failed with status ${response.status}`);
  }
}
