import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");

  const categories = await prisma.category.findMany({
    where: bucket ? { bucket } : undefined,
    orderBy: { name: "asc" },
  });
  return NextResponse.json(categories);
}
