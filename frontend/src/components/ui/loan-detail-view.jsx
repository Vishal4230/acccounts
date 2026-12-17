import { motion } from "motion/react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Receipt,
  Wallet,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { E_OUT, RiseTitle, cardV, fileV } from "@/components/ui/view-motion";
import { formatDisplayDate, formatINR } from "@/lib/loan-schedule";

const INSTALLMENT_STATUS_BADGE = {
  paid: {
    label: "Paid",
    cls: "bg-[var(--fy-soft)] text-[var(--fy-text)]",
  },
  partial: {
    label: "Partial",
    cls: "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]",
  },
  unpaid: {
    label: "Due",
    cls: "bg-muted text-muted-foreground",
  },
};

/**
 * Client & Loan Details page rendered when opening a loan record from Loan Management.
 */
export function LoanDetailView({ record, onBack, onEditSchedule }) {
  const loanCode = record?.loanId || record?.requestCode || "Loan";
  const clientName = record?.clientName || "Client";
  const loanDate = record?.loanDate || record?.disbursedDate || "";
  const loanAmount = Number(record?.loanAmount ?? record?.disbursedAmount ?? 0);
  const receivableAmount = Number(record?.receivableAmount ?? 0);
  const interestAmount = Number(
    record?.interestAmount ?? Math.max(0, receivableAmount - loanAmount)
  );
  const tenureMonths = Number(record?.tenureMonths || 0);
  const schedule = Array.isArray(record?.schedule) ? record.schedule : [];
  const paymentHistory = Array.isArray(record?.paymentHistory)
    ? record.paymentHistory
    : [];

  const totalScheduled = schedule.reduce(
    (sum, item) => sum + Number(item?.amount || 0),
    0
  );
  const totalPaid =
    schedule.length > 0
      ? schedule.reduce((sum, item) => sum + Number(item?.paidAmount || 0), 0)
      : paymentHistory.reduce((sum, item) => sum + Number(item?.amount || 0), 0);
  const effectiveReceivable =
    schedule.length > 0 ? totalScheduled : receivableAmount;
  const totalBalance = Math.max(
    0,
    Math.round((effectiveReceivable - totalPaid) * 100) / 100
  );
  const paidInstallmentsCount = schedule.filter(
    (item) => item?.status === "paid"
  ).length;
  const isSettled =
    receivableAmount > 0 &&
    Math.round(totalPaid * 100) >= Math.round(receivableAmount * 100);

  const kpiCards = [
    {
      id: "loan-amount",
      title: "Loan Amount",
      value: formatINR(loanAmount),
      note: `Interest ${formatINR(interestAmount)} · ${formatDisplayDate(loanDate)}`,
    },
    {
      id: "total-receivable",
      title: "Total Receivable",
      value: formatINR(receivableAmount),
      note: `${schedule.length} scheduled ${schedule.length === 1 ? "installment" : "installments"}`,
    },
    {
      id: "received-amount",
      title: "Received Amount",
      value: formatINR(totalPaid),
      note: `${paidInstallmentsCount} of ${schedule.length} installments paid`,
    },
    {
      id: "outstanding-balance",
      title: "Outstanding Balance",
      value: formatINR(totalBalance),
      highlight: true,
      note: isSettled ? "Fully settled" : "Remaining balance due",
    },
  ];

  return (
    <>
      {/* Breadcrumb Bar */}
      <motion.div
        variants={fileV}
        className="mb-2.5 flex min-w-0 flex-wrap items-center gap-2 px-1 sm:px-0"
      >
        <button
          type="button"
          onClick={onBack}
          className="fy-focus inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
        >
          <ChevronLeft className="size-4" strokeWidth={2} />
          <span>Loan Management</span>
        </button>

        <ChevronRight
          aria-hidden="true"
          className="size-3.5 text-muted-foreground/60"
          strokeWidth={2}
        />

        <span className="truncate text-[13.5px] font-medium text-foreground">
          {clientName}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
            isSettled
              ? "border-[color-mix(in_srgb,var(--fy-600)_28%,transparent)] bg-[var(--fy-soft)] text-[var(--fy-text)]"
              : "border-[color-mix(in_srgb,var(--fy-600)_24%,transparent)] bg-[var(--fy-soft)]/70 text-[var(--fy-text)]"
          }`}
        >
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-[var(--fy-600)]"
          />
          {isSettled ? "Settled" : "Active"}
        </span>
      </motion.div>

      {/* Client & Loan Header */}
      <div className="mb-4 min-w-0 px-1 sm:mb-5 sm:px-0">
        <RiseTitle
          text={clientName}
          id="fy-h-loan-detail"
          delay={0.08}
          className="text-[22px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[24px] xl:text-[26px] 2xl:text-[27px]"
        />
        <motion.p
          variants={fileV}
          className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground sm:text-[13.5px]"
        >
          <span className="font-semibold text-foreground tabular-nums">{loanCode}</span>
          <span aria-hidden="true">·</span>
          <span>
            {tenureMonths || schedule.length}{" "}
            {(tenureMonths || schedule.length) === 1 ? "Month" : "Months"}
          </span>
          <span aria-hidden="true">·</span>
          <span>Loan Date: {formatDisplayDate(loanDate)}</span>
          <span aria-hidden="true">·</span>
          <span>Interest: {formatINR(interestAmount)}</span>
        </motion.p>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:mb-5 sm:gap-[14px] xl:grid-cols-4 2xl:gap-4">
        {kpiCards.map((card) => (
          <motion.article
            key={card.id}
            variants={cardV}
            whileHover={{ y: -4, transition: { duration: 0.45, ease: E_OUT } }}
            className="relative flex min-h-[104px] min-w-0 flex-col rounded-[18px] bg-card p-3.5 shadow-[var(--fy-shadow)] sm:min-h-[112px] sm:rounded-[20px] sm:p-[18px] xl:min-h-[120px] 2xl:p-5"
          >
            <h2 className="text-[12px] font-medium tracking-[-0.01em] text-muted-foreground sm:text-[13.5px] 2xl:text-[14.5px]">
              {card.title}
            </h2>

            <p className="mb-1.5 mt-auto truncate pt-2 text-[clamp(15px,4.2vw,18px)] font-medium leading-tight tracking-[-0.025em] tabular-nums text-foreground sm:text-[22px] xl:text-[26px]">
              {card.value}
            </p>

            <p
              className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-[12px] 2xl:text-[13px] ${
                card.highlight ? "text-[var(--fy-text)]" : "text-muted-foreground"
              }`}
            >
              {card.badge ? (
                <span className="inline-flex items-center rounded-[5px] px-1.5 text-[10.5px] leading-4 shadow-[inset_0_0_0_1px_currentColor]">
                  {card.badge}
                </span>
              ) : null}
              <span className="min-w-0 truncate">{card.note}</span>
            </p>
          </motion.article>
        ))}
      </div>

      {/* Official Repayment Schedule Section */}
      <motion.section
        variants={cardV}
        className="mb-4 overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[var(--fy-shadow)] sm:mb-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 flex-none place-items-center rounded-xl bg-[var(--fy-soft)] text-[var(--fy-text)]">
              <CalendarDays className="size-4.5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
                Repayment Schedule
              </h2>
              <p className="hidden text-[12.5px] text-muted-foreground sm:block sm:truncate">
                Official installment schedule. Modify due dates or amounts anytime via Edit Schedule.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onEditSchedule?.(record)}
            className="fy-primary fy-focus inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-semibold shadow-[0_1px_2px_0_rgb(13_24_17/0.2)] transition-[filter,transform] active:translate-y-px"
          >
            <Pencil className="size-3.5" strokeWidth={2} />
            {schedule.length > 0 ? "Edit Schedule" : "Setup Schedule"}
          </button>
        </div>

        {schedule.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-foreground">
              No repayment schedule saved yet
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              Click Setup Schedule to configure monthly due dates and installment amounts.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Schedule Cards */}
            <div className="divide-y divide-border/60 sm:hidden">
              {schedule.map((inst, idx) => {
                const instNo = inst.installmentNo ?? idx + 1;
                const amount = Number(inst.amount || 0);
                const paid = Number(inst.paidAmount || 0);
                const balance = Math.max(0, Math.round((amount - paid) * 100) / 100);
                const statusBadge =
                  INSTALLMENT_STATUS_BADGE[inst.status] || INSTALLMENT_STATUS_BADGE.unpaid;

                return (
                  <div key={inst.id || instNo} className="space-y-2 p-3.5 text-[12.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-muted-foreground">
                          #{String(instNo).padStart(2, "0")}
                        </span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatDisplayDate(inst.dueDate)}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/40 p-2.5">
                      <div>
                        <span className="block text-[10px] uppercase tracking-[0.04em] text-muted-foreground">
                          Due Amount
                        </span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatINR(amount)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-[0.04em] text-muted-foreground">
                          Received
                        </span>
                        <span className="font-medium tabular-nums text-[var(--fy-text)]">
                          {formatINR(paid)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] uppercase tracking-[0.04em] text-muted-foreground">
                          Balance
                        </span>
                        <span className="font-medium tabular-nums text-foreground">
                          {formatINR(balance)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="space-y-1 bg-muted/35 px-3.5 py-3 text-[13px] font-semibold">
                <div className="flex items-center justify-between gap-2 text-foreground">
                  <span>
                    Total ({schedule.length}{" "}
                    {schedule.length === 1 ? "installment" : "installments"})
                  </span>
                  <span className="tabular-nums">{formatINR(totalScheduled)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[12px] font-medium tabular-nums text-muted-foreground">
                  <span>Received: {formatINR(totalPaid)}</span>
                  <span>Balance: {formatINR(totalBalance)}</span>
                </div>
              </div>
            </div>

            {/* Desktop Schedule Table */}
            <div className="hidden sm:block">
              <Table className="min-w-[720px] text-left">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-16 pl-6 pr-4">#</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Due Amount</TableHead>
                    <TableHead className="text-right">Received Amount</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="pr-6 text-center">Payment Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedule.map((inst, idx) => {
                    const instNo = inst.installmentNo ?? idx + 1;
                    const amount = Number(inst.amount || 0);
                    const paid = Number(inst.paidAmount || 0);
                    const balance = Math.max(0, Math.round((amount - paid) * 100) / 100);
                    const statusBadge =
                      INSTALLMENT_STATUS_BADGE[inst.status] || INSTALLMENT_STATUS_BADGE.unpaid;

                    return (
                      <TableRow key={inst.id || instNo}>
                        <TableCell className="pl-6 pr-4 text-[13px] tabular-nums text-muted-foreground">
                          {String(instNo).padStart(2, "0")}
                        </TableCell>
                        <TableCell className="font-medium tabular-nums text-foreground">
                          {formatDisplayDate(inst.dueDate)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums text-foreground">
                          {formatINR(amount)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums text-[var(--fy-text)]">
                          {formatINR(paid)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums text-foreground">
                          {formatINR(balance)}
                        </TableCell>
                        <TableCell className="pr-6 text-center">
                          <span
                            className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-0.5 text-[11.5px] font-semibold ${statusBadge.cls}`}
                          >
                            {statusBadge.label}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow className="hover:bg-transparent">
                    <TableCell className="pl-6 pr-4 font-semibold text-foreground" colSpan={2}>
                      Total ({schedule.length}{" "}
                      {schedule.length === 1 ? "installment" : "installments"})
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums text-foreground">
                      {formatINR(totalScheduled)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-[var(--fy-text)]">
                      {formatINR(totalPaid)}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-foreground">
                      {formatINR(totalBalance)}
                    </TableCell>
                    <TableCell className="pr-6 text-center text-[12px] font-semibold text-muted-foreground">
                      {Math.round(totalScheduled * 100) === Math.round(receivableAmount * 100)
                        ? "Matched"
                        : "Mismatch"}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          </>
        )}
      </motion.section>

      {/* Payment History Section (preserved when schedule is edited) */}
      <motion.section
        variants={cardV}
        className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[var(--fy-shadow)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 flex-none place-items-center rounded-xl bg-muted text-foreground">
              <Wallet className="size-4.5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
                Payment History
              </h2>
              <p className="hidden text-[12.5px] text-muted-foreground sm:block sm:truncate">
                Recorded collections for this loan (preserved when editing schedule).
              </p>
            </div>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-muted-foreground">
            {paymentHistory.length} {paymentHistory.length === 1 ? "payment" : "payments"}
          </span>
        </div>

        {paymentHistory.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
              <Receipt className="size-4" strokeWidth={1.85} />
            </span>
            <p className="text-[13.5px] font-medium text-foreground">
              No payments recorded yet
            </p>
            <p className="max-w-sm text-[12px] text-muted-foreground">
              Collections recorded for {loanCode} will appear here and remain intact across schedule edits.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {paymentHistory.map((payment, idx) => (
              <div
                key={payment.id || idx}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[13px] sm:px-6"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">
                    {payment.note || `Installment #${payment.installmentNo ?? idx + 1}`}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {formatDisplayDate(payment.date)}
                    {payment.method ? ` · ${payment.method}` : ""}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-[var(--fy-text)]">
                  {formatINR(payment.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </motion.section>
    </>
  );
}
