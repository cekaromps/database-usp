"use server";

import { assertSection } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

// Edit / delete of despact POs and items. FINANCE ONLY: every export below is a public
// POST endpoint, so each one re-checks the section itself (production is rejected).

const UNITS = ["pcs", "unit", "set"];

function refresh() {
  revalidatePath("/dashboard/production/job-despact");
  revalidatePath("/dashboard/finance/job-despact");
  revalidatePath("/dashboard/finance/job-despact-list");
}

/** Recompute Despact.totalIdr from its items (same formula as createDespactAction). */
async function recalcTotal(despactId: number) {
  const items = await prisma.despactItem.findMany({
    where: { despactId },
    select: { qty: true, amountIdr: true },
  });
  const total = items.reduce((s, i) => s + Number(i.amountIdr) * i.qty, 0);
  await prisma.despact.update({ where: { id: despactId }, data: { totalIdr: total } });
}

export type UpdateDespactInput = {
  customerId: number;
  quotationNumber: string;
  poNumber: string;
  attn: string;
  shortDescription: string;
  poDate: string; // yyyy-mm-dd
  dueDate: string; // yyyy-mm-dd
};

export async function updateDespactAction(
  despactId: number,
  input: UpdateDespactInput,
): Promise<string | void> {
  await assertSection("finance");

  const quotationNumber = String(input.quotationNumber ?? "").trim();
  if (!quotationNumber || quotationNumber === "-") return "Nomor Quotation wajib diisi.";
  const poNumber = String(input.poNumber ?? "").trim();
  if (!poNumber || poNumber === "-") return "Nomor PO wajib diisi.";
  const attn = String(input.attn ?? "").trim();
  if (!attn) return "Attn wajib diisi.";

  const poDate = new Date(input.poDate);
  const dueDate = new Date(input.dueDate);
  if (isNaN(poDate.getTime()) || isNaN(dueDate.getTime())) return "Tanggal tidak valid.";
  if (dueDate < poDate) return "Due Date tidak boleh sebelum PO Date.";

  const customer = await prisma.customer.findUnique({ where: { id: Number(input.customerId) } });
  if (!customer) return "Customer tidak ditemukan.";

  const existing = await prisma.despact.findUnique({ where: { id: despactId }, select: { id: true } });
  if (!existing) return "Despact tidak ditemukan.";

  await prisma.despact.update({
    where: { id: despactId },
    data: {
      customerId: customer.id,
      quotationNumber,
      poNumber,
      attn,
      shortDescription: String(input.shortDescription ?? "").trim() || "-",
      poDate,
      dueDate,
    },
  });

  refresh();
}

export async function deleteDespactAction(despactId: number): Promise<string | void> {
  await assertSection("finance");

  const existing = await prisma.despact.findUnique({ where: { id: despactId }, select: { id: true } });
  if (!existing) return "Despact tidak ditemukan.";

  // items and their comments are removed by the onDelete: Cascade relations
  await prisma.despact.delete({ where: { id: despactId } });
  refresh();
}

export type UpdateDespactItemInput = {
  description: string;
  qty: number;
  unit: string;
  amountIdr: number;
};

export async function updateDespactItemAction(
  itemId: number,
  input: UpdateDespactItemInput,
): Promise<string | void> {
  await assertSection("finance");

  const description = String(input.description ?? "").trim();
  if (!description) return "Deskripsi item wajib diisi.";
  const qty = Number(input.qty);
  if (!Number.isInteger(qty) || qty <= 0) return "Qty item tidak valid.";
  const amountIdr = Number(input.amountIdr);
  if (!(amountIdr > 0)) return "Amount item tidak valid.";
  if (!UNITS.includes(input.unit)) return "Unit tidak valid.";

  const item = await prisma.despactItem.findUnique({
    where: { id: itemId },
    select: { id: true, despactId: true },
  });
  if (!item) return "Item tidak ditemukan.";

  await prisma.$transaction(async (tx) => {
    await tx.despactItem.update({
      where: { id: itemId },
      data: { description, qty, unit: input.unit, amountIdr },
    });
    const items = await tx.despactItem.findMany({
      where: { despactId: item.despactId },
      select: { qty: true, amountIdr: true },
    });
    const total = items.reduce((s, i) => s + Number(i.amountIdr) * i.qty, 0);
    await tx.despact.update({ where: { id: item.despactId }, data: { totalIdr: total } });
  });

  refresh();
}

export async function deleteDespactItemAction(itemId: number): Promise<string | void> {
  await assertSection("finance");

  const item = await prisma.despactItem.findUnique({
    where: { id: itemId },
    select: { id: true, despactId: true },
  });
  if (!item) return "Item tidak ditemukan.";

  // a PO with no items would vanish from the list but stay in the database
  const count = await prisma.despactItem.count({ where: { despactId: item.despactId } });
  if (count <= 1) return "Item terakhir tidak bisa dihapus. Hapus seluruh PO jika diperlukan.";

  await prisma.despactItem.delete({ where: { id: itemId } });
  await recalcTotal(item.despactId);

  refresh();
}
