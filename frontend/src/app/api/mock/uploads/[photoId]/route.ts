import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { getDb } from "@/lib/mock/data";

/** Stands in for the S3/MinIO presigned URL in mock mode. */
export async function PUT(request: Request, { params }: RouteContext<"/api/mock/uploads/[photoId]">) {
  if (!env.mock) notFound();
  const { photoId } = await params;
  const db = getDb();
  if (!db.pendingPhotos.has(photoId)) return new Response("Upload URL expired", { status: 403 });
  const bytes = await request.arrayBuffer();
  db.uploads.set(photoId, { contentType: request.headers.get("content-type") ?? "image/jpeg", bytes });
  return new Response(null, { status: 200 });
}

export async function GET(_request: Request, { params }: RouteContext<"/api/mock/uploads/[photoId]">) {
  if (!env.mock) notFound();
  const { photoId } = await params;
  const blob = getDb().uploads.get(photoId);
  if (!blob) return new Response("Not found", { status: 404 });
  return new Response(blob.bytes, {
    headers: { "Content-Type": blob.contentType, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
