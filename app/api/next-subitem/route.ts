import { checkSection } from "@/lib/rbac"
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await checkSection("finance"))) return Response.json({ error: "Forbidden" }, { status: 403 })

  const { searchParams } = new URL(req.url);
  const code = (searchParams.get("code") || "").trim().toUpperCase().padStart(3, "0");
  const period = searchParams.get("period") || ""; // YYMM, same as shown in the form
  if (code === "000" || !/^\d{4}$/.test(period)) {
    return NextResponse.json({ error: "Invalid code or period" }, { status: 400 });
  }

  try {
    const prefix = `Q${code}-${period}-`;
    const rows = await prisma.invoice.findMany({
      where: { quotationNumber: { startsWith: prefix, mode: "insensitive" } },
      select: { quotationNumber: true },
      distinct: ["quotationNumber"],
    });

    // highest number used + 1 (revision suffixes are ignored, deleted gaps are not reused)
    const last = rows.reduce(
      (max, r) => Math.max(max, parseInt(r.quotationNumber.slice(prefix.length), 10) || 0),
      0,
    );

    return NextResponse.json(
      { sequence: String(last + 1).padStart(3, "0") },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Failed to get next number" }, { status: 500 });
  }
}
