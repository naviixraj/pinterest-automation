import { NextResponse } from "next/server";
import { listPinterestBoards } from "@/lib/pinterest";
import { readStore } from "@/lib/storage";

export async function GET() {
  const store = await readStore();
  const result = await listPinterestBoards(store.settings);
  return NextResponse.json(result);
}
