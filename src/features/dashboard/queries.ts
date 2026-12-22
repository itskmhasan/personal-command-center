import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { formatMonthRangeUtc } from "@/lib/utils/date";
import {
  minorUnitsToDecimalString,
  parseDecimalToMinorUnits,
  sumDecimalAmounts,
} from "@/lib/utils/money";

export interface MonthlyCashFlowPoint {
  month: string;
  income: number;
  expense: number;
}

export interface DashboardSummaryData {
  hasError: boolean;
  monthlyIncome: string;
  monthlyExpenses: string;
  availableBalance: string;
  pendingTasksCount: number;
  recentTransactions: Array<{
    id: string;
    type: "income" | "expense" | "transfer";
    amount: string;
    description: string | null;
    transaction_date: string;
  }>;
  upcomingEvents: Array<{
    id: string;
    title: string;
    event_type: string;
    starts_at: string;
    all_day: boolean;
  }>;
  pendingTasks: Array<{
    id: string;
    title: string;
    priority: "low" | "medium" | "high";
    status: "pending" | "in_progress" | "completed";
    due_date: string | null;
  }>;
  recentDocuments: Array<{
    id: string;
    title: string;
    original_filename: string;
    file_size: number;
    category: string;
    created_at: string;
  }>;
  cashFlowSeries: MonthlyCashFlowPoint[];
  hasCashFlowData: boolean;
}

function getLastSixMonthsBounds(timeZone: string): {
  months: Array<{ key: string; label: string }>;
  earliestDate: string;
} {
  const now = new Date();
  const months: Array<{ key: string; label: string }> = [];

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);

  const currentYear = Number(parts.find((p) => p.type === "year")?.value ?? now.getUTCFullYear());
  const currentMonth = Number(
    parts.find((p) => p.type === "month")?.value ?? now.getUTCMonth() + 1,
  );

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(currentYear, currentMonth - 1 - offset, 1));
    const yyyy = date.getUTCFullYear();
    const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      timeZone: "UTC",
    }).format(date);
    months.push({ key: `${yyyy}-${mm}`, label });
  }

  return {
    months,
    earliestDate: `${months[0].key}-01`,
  };
}

export async function getDashboardSummary(
  supabase: SupabaseClient<Database>,
  userId: string,
  timeZone: string,
): Promise<DashboardSummaryData> {
  const { startDate, endDate } = formatMonthRangeUtc(new Date(), timeZone);
  const { months, earliestDate } = getLastSixMonthsBounds(timeZone);
  const nowIso = new Date().toISOString();

  const [
    accountsRes,
    allTransactionsRes,
    recentTransactionsRes,
    pendingTasksRes,
    upcomingEventsRes,
    recentDocumentsRes,
  ] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, opening_balance")
      .eq("user_id", userId)
      .eq("is_archived", false),
    supabase
      .from("transactions")
      .select("type, amount, transaction_date")
      .eq("user_id", userId),
    supabase
      .from("transactions")
      .select("id, type, amount, description, transaction_date")
      .eq("user_id", userId)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("tasks")
      .select("id, title, priority, status, due_date")
      .eq("user_id", userId)
      .in("status", ["pending", "in_progress"])
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
    supabase
      .from("events")
      .select("id, title, event_type, starts_at, all_day")
      .eq("user_id", userId)
      .gte("starts_at", nowIso)
      .order("starts_at", { ascending: true })
      .limit(5),
    supabase
      .from("documents")
      .select("id, title, original_filename, file_size, category, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const hasError = Boolean(
    accountsRes.error ||
      allTransactionsRes.error ||
      recentTransactionsRes.error ||
      pendingTasksRes.error ||
      upcomingEventsRes.error ||
      recentDocumentsRes.error,
  );

  const openingTotal = sumDecimalAmounts((accountsRes.data ?? []).map((a) => a.opening_balance));

  let monthlyIncomeMinor = BigInt(0);
  let monthlyExpenseMinor = BigInt(0);
  let lifetimeIncomeMinor = BigInt(0);
  let lifetimeExpenseMinor = BigInt(0);

  const monthBuckets = new Map<string, { income: bigint; expense: bigint }>();
  for (const m of months) {
    monthBuckets.set(m.key, { income: BigInt(0), expense: BigInt(0) });
  }

  for (const tx of allTransactionsRes.data ?? []) {
    // Transfers between accounts never count as income or expenses.
    if (tx.type === "transfer") continue;
    const minor = parseDecimalToMinorUnits(tx.amount);

    if (tx.type === "income") {
      lifetimeIncomeMinor += minor;
      if (tx.transaction_date >= startDate && tx.transaction_date <= endDate) {
        monthlyIncomeMinor += minor;
      }
    } else if (tx.type === "expense") {
      lifetimeExpenseMinor += minor;
      if (tx.transaction_date >= startDate && tx.transaction_date <= endDate) {
        monthlyExpenseMinor += minor;
      }
    }

    if (tx.transaction_date >= earliestDate) {
      const key = tx.transaction_date.slice(0, 7);
      const bucket = monthBuckets.get(key);
      if (bucket) {
        if (tx.type === "income") bucket.income += minor;
        if (tx.type === "expense") bucket.expense += minor;
      }
    }
  }

  const availableBalanceMinor = openingTotal + lifetimeIncomeMinor - lifetimeExpenseMinor;

  const cashFlowSeries: MonthlyCashFlowPoint[] = months.map((m) => {
    const bucket = monthBuckets.get(m.key) ?? { income: BigInt(0), expense: BigInt(0) };
    return {
      month: m.label,
      income: Number(minorUnitsToDecimalString(bucket.income)),
      expense: Number(minorUnitsToDecimalString(bucket.expense)),
    };
  });

  const hasCashFlowData = cashFlowSeries.some((p) => p.income > 0 || p.expense > 0);

  // Also fetch exact count of pending/in_progress tasks
  const pendingTasksList = pendingTasksRes.data ?? [];

  return {
    hasError,
    monthlyIncome: minorUnitsToDecimalString(monthlyIncomeMinor),
    monthlyExpenses: minorUnitsToDecimalString(monthlyExpenseMinor),
    availableBalance: minorUnitsToDecimalString(availableBalanceMinor),
    pendingTasksCount: pendingTasksList.length,
    recentTransactions: recentTransactionsRes.data ?? [],
    upcomingEvents: upcomingEventsRes.data ?? [],
    pendingTasks: pendingTasksList,
    recentDocuments: recentDocumentsRes.data ?? [],
    cashFlowSeries,
    hasCashFlowData,
  };
}
