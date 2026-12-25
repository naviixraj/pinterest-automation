import { NextResponse } from "next/server";
import { mkdir, rm, writeFile } from "fs/promises";
import path from "path";
import os from "os";
import { randomUUID } from "crypto";
import { spawn } from "child_process";

const MAX_SLIDES = 8;
const FPS = 30;

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { windowsHide: true });
    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 4000) stderr = stderr.slice(-4000);
    });
    proc.on("error", (err) => {
      reject(new Error(`Could not start ffmpeg: ${err.message}`));
    });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-400)}`));
    });
  });
}

export async function POST(req: Request) {
  const form = await req.formData();
  const slideFiles = form
    .getAll("slides")
    .filter((entry): entry is File => entry instanceof File);

  if (slideFiles.length === 0) {
    return NextResponse.json(
      { error: "Please upload at least 1 product image first." },
      { status: 400 }
    );
  }
  if (slideFiles.length > MAX_SLIDES) {
    return NextResponse.json(
      { error: `Maximum ${MAX_SLIDES} slides supported.` },
      { status: 400 }
    );
  }

  const rawDuration = Number(form.get("durationPerSlide") || 2.5);
  const durationPerSlide = Math.min(Math.max(rawDuration || 2.5, 1.5), 6);
  const motion = String(form.get("motion") || "zoom_in");
  const framesPerSlide = Math.round(durationPerSlide * FPS);

  const jobId = randomUUID().slice(0, 8);
  const tmpDir = path.join(os.tmpdir(), `pinflow-video-${jobId}`);
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  const outputFilename = `pin_video_${Date.now()}_${jobId}.mp4`;
  const coverFilename = `pin_cover_${Date.now()}_${jobId}.jpg`;
  const outputPath = path.join(uploadsDir, outputFilename);
  const coverPath = path.join(uploadsDir, coverFilename);

  try {
    await mkdir(tmpDir, { recursive: true });
    await mkdir(uploadsDir, { recursive: true });

    const slidePaths: string[] = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const file = slideFiles[i];
      const slidePath = path.join(tmpDir, `slide_${String(i).padStart(2, "0")}.png`);
      const buf = Buffer.from(await file.arrayBuffer());
      await writeFile(slidePath, buf);
      slidePaths.push(slidePath);
    }

    const args: string[] = ["-y"];
    const filterParts: string[] = [];
    const concatInputs: string[] = [];

    for (let i = 0; i < slidePaths.length; i++) {
      args.push("-loop", "1", "-t", String(durationPerSlide), "-i", slidePaths[i]);

      if (motion === "zoom_in") {
        filterParts.push(
          `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='min(zoom+0.0012,1.10)':d=${framesPerSlide}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=${FPS},setsar=1,format=yuv420p[v${i}]`
        );
      } else if (motion === "zoom_out") {
        filterParts.push(
          `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='if(eq(on,1),1.10,max(1.0,zoom-0.0012))':d=${framesPerSlide}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=${FPS},setsar=1,format=yuv420p[v${i}]`
        );
      } else {
        filterParts.push(
          `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=${FPS},setsar=1,format=yuv420p[v${i}]`
        );
      }
      concatInputs.push(`[v${i}]`);
    }

    const filterComplex =
      slidePaths.length === 1
        ? `${filterParts[0]};[v0]null[outv]`
        : `${filterParts.join(";")};${concatInputs.join("")}concat=n=${slidePaths.length}:v=1:a=0[outv]`;

    args.push(
      "-filter_complex",
      filterComplex,
      "-map",
      "[outv]",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outputPath
    );

    await runFfmpeg(args);

    // Extract a crisp JPG cover thumbnail from the first scene for Pinterest Video Pins
    let coverImageUrl: string | undefined;
    try {
      await runFfmpeg([
        "-y",
        "-i",
        outputPath,
        "-ss",
        "0.25",
        "-vframes",
        "1",
        "-q:v",
        "2",
        coverPath,
      ]);
      coverImageUrl = `/uploads/${coverFilename}`;
    } catch {
      coverImageUrl = undefined;
    }

    return NextResponse.json({
      url: `/uploads/${outputFilename}`,
      coverImageUrl,
      filename: outputFilename,
      slidesCount: slidePaths.length,
      durationSeconds: Number((slidePaths.length * durationPerSlide).toFixed(1)),
      resolution: "1080x1920",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate MP4 video with ffmpeg.",
      },
      { status: 500 }
    );
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => null);
  }
}
