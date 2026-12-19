import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "File exceeds 25 MB limit." },
      { status: 400 }
    );
  }

  const isVideo = file.type.startsWith("video/");
  const isImage = file.type.startsWith("image/");
  if (!isVideo && !isImage) {
    return NextResponse.json(
      { error: "Only image and video files are supported." },
      { status: 400 }
    );
  }

  const originalExt = path.extname(file.name).toLowerCase().replace(/[^a-z0-9.]/g, "");
  const fallbackExt = isVideo ? ".mp4" : ".jpg";
  const ext = originalExt && originalExt.length <= 5 ? originalExt : fallbackExt;
  const filename = `${Date.now()}_${randomUUID().slice(0, 6)}${ext}`;

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadsDir, filename), bytes);

  return NextResponse.json({
    url: `/uploads/${filename}`,
    kind: isVideo ? "video" : "image",
    filename: file.name,
    size: file.size,
  });
}
