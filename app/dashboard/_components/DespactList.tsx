"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import {
  STATUS_LABELS,
  STATUS_VALUES,
  PRODUCTION_NEXT,
  FINANCE_NEXT,
  type DespactStatus,
} from "@/lib/despact-status";
import Link from "next/link"
import {
  productionUpdateStatusAction,
  financeCloseItemAction,
} from "@/app/actions/despact-status";
import { addDespactItemCommentAction } from "@/app/actions/despact-comment";
import {
  updateDespactAction,
  deleteDespactAction,
  updateDespactItemAction,
  deleteDespactItemAction,
} from "@/app/actions/despact-edit";
import type { DespactRow } from "@/lib/despact-queries";
import SoaDownloadButton from "./SoaDownloadButton";

const BADGE: Record<DespactStatus, string> = {
  ON_PROCESS: "bg-macos-blue/10 text-macos-blue border-macos-blue/30",
  READY_DELIVERY: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30",
  DELIVERY: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  CLOSE: "bg-green-500/10 text-green-600 border-green-500/30",
};

const DOT: Record<DespactStatus, string> = {
  ON_PROCESS: "bg-macos-blue",
  READY_DELIVERY: "bg-yellow-400",
  DELIVERY: "bg-purple-400",
  CLOSE: "bg-green-500",
};

const ADD_DESPACT_HREF = "/dashboard/finance/job-despact";
const FINANCE_HOME_HREF = "/dashboard/finance";
const PRODUCTION_HOME_HREF = "/dashboard/production";

const fmtIDR = (v: number) =>
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(v);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

type Filter = "ALL" | DespactStatus;

function CommentSection({
  itemId,
  comments,
  canWrite,
}: {
  itemId: number;
  comments: DespactRow["items"][number]["comments"];
  canWrite: boolean;
}) {
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    if (!text.trim()) return;
    setErr(null);
    startTransition(async () => {
      const msg = await addDespactItemCommentAction(itemId, text);
      if (msg) setErr(msg);
      else setText("");
    });
  };

  return (
    <div className="space-y-3">
      {comments.length === 0 && (
        <p className="text-xs text-macos-secondary">No comments yet.</p>
      )}

      {comments.length > 0 && (
        <ul className="space-y-2 max-h-60 overflow-y-auto">
          {comments.map((c) => (
            <li
              key={c.id}
              className="bg-macos-popover border border-macos-separator rounded-lg px-3 py-2"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-macos-primary">
                  {c.authorName}
                </span>
                <span className="text-[11px] text-macos-secondary whitespace-nowrap">
                  {fmtDateTime(c.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-sm text-macos-primary whitespace-pre-wrap break-words">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      )}

      {canWrite && (
        <div className="space-y-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
            }}
            maxLength={1000}
            rows={2}
            placeholder="Write a comment for finance..."
            className="w-full bg-macos-popover border border-macos-separator text-macos-primary rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-macos-blue transition resize-y"
          />
          {err && <p className="text-xs text-macos-red">✕ {err}</p>}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={submit}
              disabled={pending || !text.trim()}
              className="px-3 py-1.5 bg-macos-blue text-white rounded-md text-xs font-semibold hover:bg-opacity-90 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {pending ? "Sending..." : "Add Comment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


const inputCls =
  "w-full bg-macos-tertiary border border-macos-separator text-macos-primary rounded-md p-2 text-sm focus:outline-none focus:border-macos-blue transition";

function ModalShell({
  title,
  subtitle,
  error,
  pending,
  onClose,
  onSave,
  children,
}: {
  title: string;
  subtitle?: string;
  error: string | null;
  pending: boolean;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-macos-popover border border-macos-separator rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="border-b border-macos-separator pb-2">
          <h3 className="text-base font-semibold text-macos-primary">{title}</h3>
          {subtitle && <p className="mt-1 text-xs text-macos-secondary break-words">{subtitle}</p>}
        </div>
        {error && (
          <div className="p-2.5 bg-macos-red/10 border border-macos-red/30 text-macos-red rounded-lg text-xs font-medium">
            ✕ {error}
          </div>
        )}
        <div className="space-y-3">{children}</div>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="flex-1 py-2 border border-macos-separator text-macos-secondary rounded-md text-sm font-semibold hover:bg-macos-tertiary transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={pending}
            className="flex-1 py-2 bg-macos-blue text-white rounded-md text-sm font-semibold hover:bg-opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {pending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-macos-secondary mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function EditPoModal({
  po,
  customers,
  onClose,
}: {
  po: DespactRow;
  customers: { id: number; code: string; name: string }[];
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({
    customerId: po.customerId,
    quotationNumber: po.quotationNumber ?? "",
    poNumber: po.poNumber ?? "",
    attn: po.attn,
    shortDescription: po.shortDescription === "-" ? "" : po.shortDescription,
    poDate: po.poDate.slice(0, 10),
    dueDate: po.dueDate.slice(0, 10),
  });

  const save = () => {
    setErr(null);
    startTransition(async () => {
      const msg = await updateDespactAction(po.id, f);
      if (msg) setErr(msg);
      else onClose();
    });
  };

  return (
    <ModalShell
      title="Edit PO"
      subtitle={po.registrationNumber}
      error={err}
      pending={pending}
      onClose={onClose}
      onSave={save}
    >
      <Field label="Customer">
        <select
          value={f.customerId}
          onChange={(e) => setF({ ...f, customerId: Number(e.target.value) })}
          className={inputCls}
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quotation Number *">
          <input className={`${inputCls} font-mono`} value={f.quotationNumber} onChange={(e) => setF({ ...f, quotationNumber: e.target.value })} />
        </Field>
        <Field label="PO Number *">
          <input className={`${inputCls} font-mono`} value={f.poNumber} onChange={(e) => setF({ ...f, poNumber: e.target.value })} />
        </Field>
      </div>
      <Field label="Attn *">
        <input className={inputCls} value={f.attn} onChange={(e) => setF({ ...f, attn: e.target.value })} />
      </Field>
      <Field label="Short Description">
        <input className={inputCls} value={f.shortDescription} onChange={(e) => setF({ ...f, shortDescription: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="PO Date">
          <input type="date" className={inputCls} value={f.poDate} onChange={(e) => setF({ ...f, poDate: e.target.value })} />
        </Field>
        <Field label="Due Date">
          <input type="date" className={inputCls} value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} />
        </Field>
      </div>
    </ModalShell>
  );
}

function EditItemModal({
  item,
  onClose,
}: {
  item: DespactRow["items"][number];
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({
    description: item.description,
    qty: String(item.qty),
    unit: item.unit,
    amountIdr: String(item.amountIdr ?? ""),
  });

  const save = () => {
    setErr(null);
    startTransition(async () => {
      const msg = await updateDespactItemAction(item.id, {
        description: f.description,
        qty: Number(f.qty),
        unit: f.unit,
        amountIdr: Number(f.amountIdr),
      });
      if (msg) setErr(msg);
      else onClose();
    });
  };

  return (
    <ModalShell title="Edit Item" error={err} pending={pending} onClose={onClose} onSave={save}>
      <Field label="Description *">
        <textarea rows={2} className={`${inputCls} resize-y`} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Qty *">
          <input type="number" min={1} step={1} className={inputCls} value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} />
        </Field>
        <Field label="Unit">
          <select className={inputCls} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>
            <option value="pcs">pcs</option>
            <option value="unit">unit</option>
            <option value="set">set</option>
          </select>
        </Field>
        <Field label="Amount IDR *">
          <input type="number" min={0} step="any" className={inputCls} value={f.amountIdr} onChange={(e) => setF({ ...f, amountIdr: e.target.value })} />
        </Field>
      </div>
    </ModalShell>
  );
}

export default function DespactList({
  despacts,
  mode,
  customers = [],
}: {
  despacts: DespactRow[];
  mode: "production" | "finance";
  customers?: { id: number; code: string; name: string }[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
    const [openComments, setOpenComments] = useState<Set<number>>(new Set());
  // An item waiting for a reference number before its status can change:
  //  - "do":      production moving an item to Ready Delivery needs a DO number
  //  - "invoice": finance closing an item needs an invoice number
  const [prompt, setPrompt] = useState<{
    kind: "do" | "invoice";
    id: number;
    description: string;
  } | null>(null);
  const [promptValue, setPromptValue] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);

  // Finance-only edit / delete. The server actions re-check the role; this only hides the UI.
  const canEdit = mode === "finance";
  const [editPo, setEditPo] = useState<DespactRow | null>(null);
  const [editItem, setEditItem] = useState<DespactRow["items"][number] | null>(null);
  const [confirmDel, setConfirmDel] = useState<
    | { kind: "po"; id: number; label: string }
    | { kind: "item"; id: number; label: string }
    | null
  >(null);
  const [delError, setDelError] = useState<string | null>(null);

  const submitDelete = () => {
    if (!confirmDel) return;
    setDelError(null);
    startTransition(async () => {
      const msg =
        confirmDel.kind === "po"
          ? await deleteDespactAction(confirmDel.id)
          : await deleteDespactItemAction(confirmDel.id);
      if (msg) setDelError(msg);
      else setConfirmDel(null);
    });
  };

  const openPrompt = (kind: "do" | "invoice", id: number, description: string) => {
    setPromptValue("");
    setPromptError(null);
    setPrompt({ kind, id, description });
  };

  const submitPrompt = () => {
    if (!prompt) return;
    const value = promptValue.trim();
    if (!value) {
      setPromptError(
        prompt.kind === "do"
          ? "Nomor DO wajib diisi untuk Ready Delivery."
          : "Nomor Invoice wajib diisi untuk menutup item.",
      );
      return;
    }
    setPromptError(null);
    startTransition(async () => {
      const msg =
        prompt.kind === "do"
          ? await productionUpdateStatusAction(prompt.id, "READY_DELIVERY", value)
          : await financeCloseItemAction(prompt.id, value);
      if (msg) setPromptError(msg);
      else setPrompt(null);
    });
  };

  const toggleComments = (itemId: number) =>
    setOpenComments((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });

  const showPrice = mode === "finance";

  const run = (fn: () => Promise<string | void>) => {
    setError(null);
    startTransition(async () => {
      const msg = await fn();
      if (msg) setError(msg);
    });
  };

  const counts = useMemo(() => {
    const c: Record<DespactStatus, number> = {
      ON_PROCESS: 0,
      READY_DELIVERY: 0,
      DELIVERY: 0,
      CLOSE: 0,
    };
    despacts.forEach((d) => d.items.forEach((i) => c[i.status]++));
    return c;
  }, [despacts]);
  const totalItems = STATUS_VALUES.reduce((s, k) => s + counts[k], 0);

  const q = search.trim().toLowerCase();
  const visible = despacts
    .map((d) => ({
      ...d,
      shownItems:
        filter === "ALL" ? d.items : d.items.filter((i) => i.status === filter).
        slice()
        .sort(
          (a, b) => Number(a.status === "CLOSE") - Number(b.status === "CLOSE")
        ),
    }))
    .filter((d) => {
      if (d.shownItems.length === 0) return false;
      if (!q) return true;
      return (
        d.registrationNumber.toLowerCase().includes(q) ||
        d.customerName.toLowerCase().includes(q) ||
        d.items.some((i) => i.description.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const aClosed = a.items.length > 0 && a.items.every((i) => i.status === "CLOSE");
      const bClosed = b.items.length > 0 && b.items.every((i) => i.status === "CLOSE");
      return Number(aClosed) - Number(bClosed);
    });

  const chip = (active: boolean) =>
    `inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
      active
        ? "bg-macos-blue text-white border-macos-blue"
        : "bg-macos-popover text-macos-secondary border-macos-separator hover:text-macos-primary"
    }`;

  return (
    <div className="space-y-5">
        {mode === "finance" && (
      <div>
        <Link
          href={FINANCE_HOME_HREF}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-macos-separator bg-macos-popover text-macos-secondary rounded-md text-xs font-semibold hover:text-macos-primary hover:border-macos-blue transition"
        >
          ← Back to Finance
        </Link>
      </div>
    )}

        {mode === "production" && (
      <div>
        <Link
          href={PRODUCTION_HOME_HREF}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-macos-separator bg-macos-popover text-macos-secondary rounded-md text-xs font-semibold hover:text-macos-primary hover:border-macos-blue transition"
        >
          ← Back to production
        </Link>
      </div>
    )}
      {/* Toolbar */}
      <div className="space-y-3">
  <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
    <input
      type="text"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      placeholder="Search registration no, customer, or item..."
      className="w-full bg-macos-popover border border-macos-separator text-macos-primary rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-macos-blue transition"
    />

    <a
      href={`/api/despact/report?mode=${mode}`}
      download
      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-macos-separator bg-macos-popover text-macos-primary rounded-lg text-sm font-semibold hover:border-macos-blue hover:text-macos-blue transition whitespace-nowrap shadow-sm"
    >
      ⬇ Excel Report
    </a>

    {mode === "finance" && <SoaDownloadButton customers={customers} />}

    {mode === "finance" && (
      <Link
        href={ADD_DESPACT_HREF}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-macos-blue text-white rounded-lg text-sm font-semibold hover:bg-opacity-90 active:scale-[0.99] transition whitespace-nowrap shadow-sm"
      >
        ＋ Add Despact
      </Link>
    )}
  </div>


        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={chip(filter === "ALL")}
          >
            All
            <span className="opacity-70">{totalItems}</span>
          </button>
          {STATUS_VALUES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(filter === s ? "ALL" : s)}
              className={chip(filter === s)}
            >
              <span className={`h-2 w-2 rounded-full ${DOT[s]}`} />
              {STATUS_LABELS[s]}
              <span className="opacity-70">{counts[s]}</span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-macos-red/10 border border-macos-red/30 text-macos-red rounded-lg text-sm font-medium">
          ✕ {error}
        </div>
      )}

      {visible.length === 0 && (
        <div className="py-16 text-center text-sm text-macos-secondary bg-macos-popover border border-macos-separator rounded-xl">
          No despact records found.
        </div>
      )}

      {/* Despact cards */}
      {visible.map((d) => {
        const closed = d.items.filter((i) => i.status === "CLOSE").length;
        const total = d.items.length;
        const allClosed = closed === total;
        const overdue = !allClosed && new Date(d.dueDate) < new Date();
        const pct = total ? Math.round((closed / total) * 100) : 0;

        return (
          <section
            key={d.id}
            className="bg-macos-popover border border-macos-separator rounded-xl shadow-sm overflow-hidden"
          >
            {/* Header */}
            <header className="px-5 py-4 border-b border-macos-separator flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-base font-semibold text-macos-primary">
                    {d.registrationNumber}
                  </h2>
                  {allClosed && (
                    <span className="px-2 py-0.5 rounded-full border text-[11px] font-semibold bg-green-500/10 text-green-600 border-green-500/30">
                      Completed
                    </span>
                  )}
                  {overdue && (
                    <span className="px-2 py-0.5 rounded-full border text-[11px] font-semibold bg-macos-red/10 text-macos-red border-macos-red/30">
                      Overdue
                    </span>
                  )}
                </div>
                {(d.quotationNumber || d.poNumber) && (
                  <p className="text-xs font-mono text-macos-secondary">
                    {d.quotationNumber && <>Quotation: {d.quotationNumber}</>}
                    {d.quotationNumber && d.poNumber && " · "}
                    {d.poNumber && <>PO: {d.poNumber}</>}
                  </p>
                )}
                <p className="text-sm text-macos-primary font-medium truncate">
                  {d.customerName}
                </p>
                <p className="text-xs text-macos-secondary">
                  Attn: {d.attn}
                  {d.shortDescription && d.shortDescription !== "-" && (
                    <> · {d.shortDescription}</>
                  )}
                </p>
              </div>

              <dl
                className={`grid gap-x-6 gap-y-1 text-xs md:text-right shrink-0 ${
                  showPrice ? "grid-cols-3" : "grid-cols-2"
                }`}
              >
                <div>
                  <dt className="text-macos-secondary">PO Date</dt>
                  <dd className="mt-0.5 text-macos-primary font-medium">
                    {fmtDate(d.poDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-macos-secondary">Due Date</dt>
                  <dd
                    className={`mt-0.5 font-medium ${
                      overdue ? "text-macos-red" : "text-macos-primary"
                    }`}
                  >
                    {fmtDate(d.dueDate)}
                  </dd>
                </div>
                {showPrice && d.totalIdr !== null && (
                  <div>
                    <dt className="text-macos-secondary">Total</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-macos-primary">
                      {fmtIDR(d.totalIdr)}
                    </dd>
                  </div>
                )}
              </dl>

              {canEdit && (
                <div className="flex gap-2 shrink-0 md:ml-2">
                  <button
                    type="button"
                    onClick={() => setEditPo(d)}
                    className="px-3 py-1.5 border border-macos-separator bg-macos-base text-macos-primary rounded-md text-xs font-semibold hover:border-macos-blue hover:text-macos-blue transition cursor-pointer"
                  >
                    ✎ Edit PO
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDelError(null);
                      setConfirmDel({ kind: "po", id: d.id, label: d.registrationNumber });
                    }}
                    className="px-3 py-1.5 border border-macos-red/30 bg-macos-red/10 text-macos-red rounded-md text-xs font-semibold hover:bg-macos-red hover:text-white transition cursor-pointer"
                  >
                    🗑 Delete PO
                  </button>
                </div>
              )}
            </header>

            {/* Progress */}
            <div className="px-5 py-2.5 border-b border-macos-separator flex items-center gap-3 bg-macos-base">
              <div className="h-1.5 flex-1 rounded-full bg-macos-separator overflow-hidden">
                <div
                  className="h-full bg-green-500 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[11px] text-macos-secondary whitespace-nowrap">
                {closed}/{total} closed
              </span>
            </div>

            {/* Items */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] table-fixed text-sm">
                <colgroup>
                  <col />
                  <col className="w-24" />
                  {showPrice && <col className="w-36" />}
                  <col className="w-40" />
                  <col className={canEdit ? "w-60" : "w-44"} />
                </colgroup>
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-macos-secondary">
                    <th className="px-5 py-2.5 font-semibold">Item</th>
                    <th className="px-3 py-2.5 font-semibold text-center">
                      Qty
                    </th>
                    {showPrice && (
                      <th className="px-3 py-2.5 font-semibold text-right">
                        Amount IDR
                      </th>
                    )}
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                    <th className="px-5 py-2.5 font-semibold text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-macos-separator">
                  {d.shownItems.map((item) => {
                    const nextProd = PRODUCTION_NEXT[item.status];
                    const canClose =
                      FINANCE_NEXT[item.status].includes("CLOSE");

                    return (
                      <Fragment key={item.id}>
                      <tr
                        className="text-macos-primary hover:bg-macos-base transition-colors"
                      >
                        <td className="px-5 py-3 align-middle break-words">
                          {item.description}
                          <button
                            type="button"
                            onClick={() => toggleComments(item.id)}
                            className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-macos-secondary hover:text-macos-blue transition cursor-pointer"
                          >
                            💬 Comments ({item.comments.length}){" "}
                            {openComments.has(item.id) ? "▲" : "▼"}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          {item.qty}{" "}
                          <span className="text-macos-secondary text-xs">
                            {item.unit}
                          </span>
                        </td>
                        {showPrice && (
                          <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                            {item.amountIdr !== null
                              ? fmtIDR(item.amountIdr)
                              : "-"}
                          </td>
                        )}
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap ${BADGE[item.status]}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${DOT[item.status]}`}
                            />
                            {STATUS_LABELS[item.status]}
                          </span>
                          {item.doNumber && (
                            <p className="mt-1 text-[11px] font-mono text-macos-secondary break-all">
                              DO: {item.doNumber}
                            </p>
                          )}
                          {item.invoiceNumber && (
                            <p className="mt-0.5 text-[11px] font-mono text-macos-secondary break-all">
                              INV: {item.invoiceNumber}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {mode === "production" &&
                            nextProd.map((to) => (
                              <button
                                key={to}
                                type="button"
                                disabled={isPending}
                                onClick={() =>
                                  to === "READY_DELIVERY"
                                    ? openPrompt("do", item.id, item.description)
                                    : run(() =>
                                        productionUpdateStatusAction(item.id, to),
                                      )
                                }
                                className="px-3 py-1.5 bg-macos-blue/10 border border-macos-blue/30 text-macos-blue rounded-md text-xs font-semibold hover:bg-macos-blue hover:text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                → {STATUS_LABELS[to]}
                              </button>
                            ))}

                          {mode === "finance" && canClose && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                openPrompt("invoice", item.id, item.description)
                              }
                              className="px-3 py-1.5 bg-green-500/10 border border-green-500/30 text-green-600 rounded-md text-xs font-semibold hover:bg-green-500 hover:text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              ✓ Close
                            </button>
                          )}

                          {((mode === "production" && nextProd.length === 0) ||
                            (mode === "finance" && !canClose && !canEdit)) && (
                            <span className="text-macos-secondary text-xs">
                              —
                            </span>
                          )}

                          {canEdit && (
                            <span className="inline-flex gap-1.5 ml-2 align-middle">
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => setEditItem(item)}
                                className="px-2.5 py-1.5 border border-macos-separator bg-macos-base text-macos-primary rounded-md text-xs font-semibold hover:border-macos-blue hover:text-macos-blue transition cursor-pointer disabled:opacity-50"
                              >
                                ✎ Edit
                              </button>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  setDelError(null);
                                  setConfirmDel({ kind: "item", id: item.id, label: item.description });
                                }}
                                className="px-2.5 py-1.5 border border-macos-red/30 bg-macos-red/10 text-macos-red rounded-md text-xs font-semibold hover:bg-macos-red hover:text-white transition cursor-pointer disabled:opacity-50"
                              >
                                🗑
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                      {openComments.has(item.id) && (
                        <tr>
                          <td
                            colSpan={showPrice ? 5 : 4}
                            className="px-5 py-3 bg-macos-base"
                          >
                            <CommentSection
                              itemId={item.id}
                              comments={item.comments}
                              canWrite={mode === "production"}
                            />
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {canEdit && editPo && (
        <EditPoModal po={editPo} customers={customers} onClose={() => setEditPo(null)} />
      )}
      {canEdit && editItem && (
        <EditItemModal item={editItem} onClose={() => setEditItem(null)} />
      )}

      {canEdit && confirmDel && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-macos-popover border border-macos-separator rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="border-b border-macos-separator pb-2">
              <h3 className="text-base font-semibold text-macos-primary">
                {confirmDel.kind === "po" ? "Delete PO" : "Delete Item"}
              </h3>
              <p className="mt-1 text-xs text-macos-secondary break-words">{confirmDel.label}</p>
            </div>
            <p className="text-sm text-macos-primary">
              {confirmDel.kind === "po"
                ? "This permanently deletes the PO together with all its items and comments."
                : "This permanently deletes this item and its comments. The PO total will be recalculated."}
            </p>
            {delError && (
              <div className="p-2.5 bg-macos-red/10 border border-macos-red/30 text-macos-red rounded-lg text-xs font-medium">
                ✕ {delError}
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDel(null)}
                disabled={isPending}
                className="flex-1 py-2 border border-macos-separator text-macos-secondary rounded-md text-sm font-semibold hover:bg-macos-tertiary transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitDelete}
                disabled={isPending}
                className="flex-1 py-2 bg-macos-red text-white rounded-md text-sm font-semibold hover:bg-opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reference number prompt: DO number for Ready Delivery, invoice number to close */}
      {prompt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-macos-popover border border-macos-separator rounded-xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="border-b border-macos-separator pb-2">
              <h3 className="text-base font-semibold text-macos-primary">
                {prompt.kind === "do" ? "Move to Ready Delivery" : "Close Item"}
              </h3>
              <p className="mt-1 text-xs text-macos-secondary break-words">
                {prompt.description}
              </p>
            </div>

            {promptError && (
              <div className="p-2.5 bg-macos-red/10 border border-macos-red/30 text-macos-red rounded-lg text-xs font-medium">
                ✕ {promptError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-macos-secondary mb-1.5">
                {prompt.kind === "do" ? "DO Number *" : "Invoice Number *"}
              </label>
              <input
                type="text"
                autoFocus
                maxLength={50}
                value={promptValue}
                disabled={isPending}
                onChange={(e) => setPromptValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitPrompt();
                  }
                }}
                placeholder={
                  prompt.kind === "do" ? "e.g. DO-2610-001" : "e.g. INV-2610-001"
                }
                className="w-full bg-macos-tertiary border border-macos-separator text-macos-primary rounded-md p-2 text-sm focus:outline-none focus:border-macos-blue transition font-mono"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPrompt(null)}
                disabled={isPending}
                className="flex-1 py-2 border border-macos-separator text-macos-secondary rounded-md text-sm font-semibold hover:bg-macos-tertiary transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitPrompt}
                disabled={isPending || !promptValue.trim()}
                className={`flex-1 py-2 text-white rounded-md text-sm font-semibold hover:bg-opacity-90 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  prompt.kind === "do" ? "bg-macos-blue" : "bg-green-600"
                }`}
              >
                {isPending
                  ? "Saving..."
                  : prompt.kind === "do"
                    ? "→ Ready Delivery"
                    : "✓ Close Item"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}