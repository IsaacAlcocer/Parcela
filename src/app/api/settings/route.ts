import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const configs = await prisma.appConfig.findMany();
  const result: Record<string, string> = {};
  for (const c of configs) {
    result[c.key] = c.value;
  }
  return NextResponse.json(result);
}

export async function PUT(request: Request) {
  const { key, value } = await request.json();

  await prisma.appConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });

  return NextResponse.json({ success: true });
}
