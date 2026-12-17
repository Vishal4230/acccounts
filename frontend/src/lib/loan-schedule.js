import { formatNumericDate } from "@/lib/workflow";

const LOANS_STORAGE_KEY = "loan_management.loans.v1";

/** Formats a numeric value using Indian locale currency style. */
export function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/** Formats a YYYY-MM-DD date string to dd-mm-yyyy for display. */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T12:00:00`);
  return Number.isNaN(d.getTime()) ? dateStr : formatNumericDate(d);
}

/** Formats user input digits into Indian comma grouping (up to 2 decimal places). */
export function formatIndianNumberInput(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d.]/g, "");
  if (!cleaned) return "";
  const dotIdx = cleaned.indexOf(".");
  const hasDot = dotIdx >= 0;
  let intPart = hasDot ? cleaned.slice(0, dotIdx) : cleaned;
  const decPart = hasDot ? cleaned.slice(dotIdx + 1).replace(/\./g, "").slice(0, 2) : "";
  if (intPart.length > 1) {
    intPart = intPart.replace(/^0+(?=\d)/, "");
  }
  const formattedInt =
    intPart.length > 3
      ? `${intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${intPart.slice(-3)}`
      : intPart;
  if (!hasDot) return formattedInt;
  return `${formattedInt || "0"}.${decPart}`;
}

/** Parses an Indian-formatted numeric string into a finite number or NaN. */
export function parseIndianNumber(val) {
  const clean = String(val ?? "").replace(/,/g, "");
  const num = Number.parseFloat(clean);
  return Number.isFinite(num) ? num : NaN;
}

/** Loads persisted loans safely from browser storage. */
export function loadStoredLoans() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      allocations: Array.isArray(item?.allocations) ? item.allocations : [],
      schedule: Array.isArray(item?.schedule) ? item.schedule : [],
      paymentHistory: Array.isArray(item?.paymentHistory) ? item.paymentHistory : [],
    }));
  } catch {
    return [];
  }
}

/** Persists loans safely to browser storage. */
export function saveStoredLoans(loans) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOANS_STORAGE_KEY,
      JSON.stringify(Array.isArray(loans) ? loans : [])
    );
  } catch {
    // Ignore storage quota or restricted context errors.
  }
}

/** Generates a collision-safe sequential Loan ID such as LN-0001. */
export function generateUniqueLoanId(existingLoans = []) {
  const existingCodes = new Set();
  let maxSeq = 0;

  for (const item of existingLoans) {
    for (const candidate of [item?.loanId, item?.requestCode]) {
      const clean = String(candidate || "").trim().toUpperCase();
      if (!clean) continue;
      existingCodes.add(clean);
      const match = /^LN-(\d+)$/.exec(clean);
      if (match) {
        const seq = Number.parseInt(match[1], 10);
        if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  let nextCode = `LN-${String(nextSeq).padStart(4, "0")}`;
  while (existingCodes.has(nextCode)) {
    nextSeq += 1;
    nextCode = `LN-${String(nextSeq).padStart(4, "0")}`;
  }
  return nextCode;
}

/** Generates a unique internal record ID that cannot collide with existing records. */
export function createUniqueLoanRecordId(existingLoans = []) {
  const existingIds = new Set(existingLoans.map((item) => String(item?.id || "")));
  const randomPart =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let candidate = `loan-${randomPart}`;
  let counter = 1;
  while (existingIds.has(candidate)) {
    candidate = `loan-${randomPart}-${counter}`;
    counter += 1;
  }
  return candidate;
}

/** Adds months to an ISO YYYY-MM-DD date while clamping to the target month's last day. */
export function addMonthsClamped(isoDateStr, monthsToAdd) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDateStr || "").trim());
  const baseDate = match
    ? {
        year: Number(match[1]),
        monthIndex: Number(match[2]) - 1,
        day: Number(match[3]),
      }
    : (() => {
        const now = new Date();
        return {
          year: now.getFullYear(),
          monthIndex: now.getMonth(),
          day: now.getDate(),
        };
      })();

  const totalMonths = baseDate.year * 12 + baseDate.monthIndex + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const maxDayInTargetMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(baseDate.day, maxDayInTargetMonth);

  return `${targetYear}-${String(targetMonthIndex + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

/** Generates default monthly installment rows equally dividing the total receivable amount. */
export function buildDefaultRepaymentSchedule({ loanDate, tenureMonths, receivableAmount }) {
  const count = Math.max(1, Number.parseInt(tenureMonths, 10) || 1);
  const totalPaise = Math.max(0, Math.round(Number(receivableAmount || 0) * 100));
  const basePaise = Math.floor(totalPaise / count);
  const remainder = totalPaise % count;
  const seed = Date.now();

  return Array.from({ length: count }, (_, idx) => {
    const amountPaise = idx < remainder ? basePaise + 1 : basePaise;
    return {
      id: `inst-${seed}-${idx + 1}`,
      installmentNo: idx + 1,
      dueDate: addMonthsClamped(loanDate, idx + 1),
      amount: amountPaise / 100,
      paidAmount: 0,
      status: "unpaid",
    };
  });
}

/** Evaluates scheduled totals and difference against the loan's total receivable in exact paise. */
export function evaluateRepaymentSchedule(rows = [], receivableAmount = 0) {
  const receivablePaise = Math.max(0, Math.round(Number(receivableAmount || 0) * 100));
  let scheduledPaise = 0;

  for (const row of rows) {
    const amt = typeof row.amount === "number" ? row.amount : parseIndianNumber(row.amount);
    const rowAmtPaise = Number.isFinite(amt) && amt >= 0 ? Math.round(amt * 100) : 0;
    scheduledPaise += rowAmtPaise;
  }

  const diffPaise = receivablePaise - scheduledPaise;
  return {
    totalReceivable: receivablePaise / 100,
    totalScheduled: scheduledPaise / 100,
    difference: diffPaise / 100,
    diffPaise,
    isMatched: diffPaise === 0,
  };
}

/** Merges edited due dates and amounts onto an existing schedule without altering payment history. */
export function mergeEditedSchedule(existingSchedule = [], editedRows = [], loanCode = "") {
  const existingById = new Map(
    (Array.isArray(existingSchedule) ? existingSchedule : []).map((row) => [String(row?.id || ""), row])
  );

  return editedRows.map((row, idx) => {
    const existing = existingById.get(String(row?.id || ""));
    const parsedAmount =
      typeof row.amount === "number" ? row.amount : parseIndianNumber(row.amount);
    const cleanAmount = Number.isFinite(parsedAmount)
      ? Math.max(0, Math.round(parsedAmount * 100) / 100)
      : 0;
    const preservedPaid = Number(existing?.paidAmount ?? row?.paidAmount ?? 0);
    const paidAmount = Number.isFinite(preservedPaid) ? Math.max(0, preservedPaid) : 0;
    const cleanPaise = Math.round(cleanAmount * 100);
    const paidPaise = Math.round(paidAmount * 100);

    let status = "unpaid";
    if (cleanPaise > 0 && paidPaise >= cleanPaise) {
      status = "paid";
    } else if (paidPaise > 0) {
      status = "partial";
    }

    const resolvedLoanId = String(loanCode || existing?.loanId || row?.loanId || "").trim();

    return {
      ...(existing || {}),
      id: row?.id || existing?.id || `inst-${Date.now()}-${idx + 1}`,
      ...(resolvedLoanId ? { loanId: resolvedLoanId } : {}),
      installmentNo: idx + 1,
      dueDate: row.dueDate,
      amount: cleanAmount,
      paidAmount,
      status,
    };
  });
}

/** Checks whether a record represents a loan entry created in Loan Management. */
export function isLoanRecord(record) {
  return Boolean(
    record &&
      (record.recordType === "loan" ||
        (Number.isFinite(Number(record.loanAmount)) &&
          Number.isFinite(Number(record.receivableAmount))))
  );
}
