import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  FileText,
  FolderOpen,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { CashFlowChart } from "@/features/dashboard/components/cash-flow-chart";
import { getDashboardSummary } from "@/features/dashboard/queries";
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE, type AppLocale } from "@/lib/constants";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { formatBytes } from "@/lib/utils";
import { formatFullHeaderDate, formatLocaleDate, formatLocaleNumber } from "@/lib/utils/date";
import { formatCurrency } from "@/lib/utils/money";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  const locale: AppLocale = localeParam === "bn" ? "bn" : "en";
  setRequestLocale(locale);

  const { user, supabase } = await requireAuthenticatedUser(locale);
  const t = await getTranslations("dashboard");
  const tCommon = await getTranslations("common");

  const [{ data: profile }, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("user_settings").select("timezone, currency").eq("user_id", user.id).maybeSingle(),
  ]);

  const timeZone = settings?.timezone || DEFAULT_TIMEZONE;
  const currency = settings?.currency || DEFAULT_CURRENCY;
  const displayName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "") ||
    user.email?.split("@")[0] ||
    "Owner";

  const summary = await getDashboardSummary(supabase, user.id, timeZone);

  const statCards = [
    {
      label: t("stats.monthlyIncome"),
      hint: t("stats.monthlyIncomeHint"),
      value: formatCurrency(summary.monthlyIncome, locale, currency),
      icon: TrendingUp,
      tone: "text-success bg-success-muted",
    },
    {
      label: t("stats.monthlyExpenses"),
      hint: t("stats.monthlyExpensesHint"),
      value: formatCurrency(summary.monthlyExpenses, locale, currency),
      icon: TrendingDown,
      tone: "text-danger bg-danger-muted",
    },
    {
      label: t("stats.availableBalance"),
      hint: t("stats.availableBalanceHint"),
      value: formatCurrency(summary.availableBalance, locale, currency),
      icon: Wallet,
      tone: "text-primary bg-primary-muted",
    },
    {
      label: t("stats.pendingTasks"),
      hint: t("stats.pendingTasksHint"),
      value: formatLocaleNumber(summary.pendingTasksCount, locale),
      icon: CheckSquare,
      tone: "text-warning bg-warning-muted",
    },
  ];

  const quickActions = [
    { href: "/finance", label: t("quickActions.newTransaction"), icon: Wallet },
    { href: "/tasks", label: t("quickActions.newTask"), icon: CheckSquare },
    { href: "/notes", label: t("quickActions.newNote"), icon: FileText },
    { href: "/documents", label: t("quickActions.uploadDocument"), icon: FolderOpen },
    { href: "/calendar", label: t("quickActions.newEvent"), icon: CalendarDays },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t("welcome", { name: displayName })}
          </h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="text-xs font-medium text-muted-foreground">
          {formatFullHeaderDate(new Date(), locale, timeZone)}
        </div>
      </div>

      {/* Live DB Error Banner */}
      {summary.hasError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-muted p-4 text-xs"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <div className="space-y-1">
            <p className="font-semibold text-danger">{t("errorBanner.title")}</p>
            <p className="text-muted-foreground">{t("errorBanner.description")}</p>
          </div>
        </div>
      )}

      {/* Phase 1 Status Notice */}
      {!summary.hasError && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary-muted px-4 py-3 text-xs">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">{t("setupBanner.title")}</p>
            <p className="text-muted-foreground">{t("setupBanner.description")}</p>
          </div>
        </div>
      )}

      {/* Summary Metrics */}
      <section aria-label="Summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="transition-colors hover:border-border/80">
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">{stat.label}</span>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{stat.hint}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t("quickActions.title")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Button key={action.href} asChild variant="secondary" size="sm">
                <Link href={action.href}>
                  <Plus className="h-3.5 w-3.5 text-primary" />
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{action.label}</span>
                </Link>
              </Button>
            );
          })}
        </CardContent>
      </Card>

      {/* Chart + Pending Tasks */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle>{t("chart.title")}</CardTitle>
              <CardDescription>{t("chart.description", { currency })}</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/finance">{tCommon("viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {summary.hasCashFlowData ? (
              <CashFlowChart
                data={summary.cashFlowSeries}
                incomeLabel={t("chart.income")}
                expenseLabel={t("chart.expense")}
              />
            ) : (
              <EmptyState
                icon={Wallet}
                title={t("chart.emptyTitle")}
                description={t("chart.emptyDescription")}
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/finance">{t("emptyAction")}</Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t("pendingTasksList.title")}</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/tasks">{tCommon("viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {summary.pendingTasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title={t("pendingTasksList.emptyTitle")}
                description={t("pendingTasksList.emptyDescription")}
              />
            ) : (
              <ul className="space-y-2.5">
                {summary.pendingTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border bg-[#141923] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{task.title}</p>
                      {task.due_date && (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatLocaleDate(task.due_date, locale, timeZone)}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        task.priority === "high"
                          ? "danger"
                          : task.priority === "medium"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {task.priority}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Transactions, Upcoming Events, Recent Documents */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t("recentTransactions.title")}</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/finance">{tCommon("viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {summary.recentTransactions.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title={t("recentTransactions.emptyTitle")}
                description={t("recentTransactions.emptyDescription")}
              />
            ) : (
              <ul className="space-y-2">
                {summary.recentTransactions.map((tx) => {
                  const Icon =
                    tx.type === "income"
                      ? ArrowDownLeft
                      : tx.type === "expense"
                        ? ArrowUpRight
                        : ArrowLeftRight;
                  const color =
                    tx.type === "income"
                      ? "text-success"
                      : tx.type === "expense"
                        ? "text-danger"
                        : "text-muted-foreground";
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-[#141923] px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-foreground">
                            {tx.description || tx.type}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatLocaleDate(tx.transaction_date, locale, timeZone)}
                          </p>
                        </div>
                      </div>
                      <span className={`font-mono text-xs font-semibold tabular-nums ${color}`}>
                        {tx.type === "expense" ? "−" : tx.type === "income" ? "+" : ""}
                        {formatCurrency(tx.amount, locale, currency)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t("upcomingEvents.title")}</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/calendar">{tCommon("viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {summary.upcomingEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title={t("upcomingEvents.emptyTitle")}
                description={t("upcomingEvents.emptyDescription")}
              />
            ) : (
              <ul className="space-y-2">
                {summary.upcomingEvents.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border bg-[#141923] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{event.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatLocaleDate(event.starts_at, locale, timeZone)}
                      </p>
                    </div>
                    <Badge variant="neutral">{event.event_type}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{t("recentDocuments.title")}</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/documents">{tCommon("viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {summary.recentDocuments.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title={t("recentDocuments.emptyTitle")}
                description={t("recentDocuments.emptyDescription")}
              />
            ) : (
              <ul className="space-y-2">
                {summary.recentDocuments.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-[#141923] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{doc.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatBytes(doc.file_size, locale)} ·{" "}
                        {formatLocaleDate(doc.created_at, locale, timeZone)}
                      </p>
                    </div>
                    <Badge variant="neutral">{doc.category}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
