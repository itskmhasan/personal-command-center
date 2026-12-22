import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ModulePlaceholderProps {
  moduleKey: "finance" | "tasks" | "notes" | "calendar" | "documents" | "family" | "tools";
  phase: 2 | 3 | 4 | 5;
}

export async function ModulePlaceholder({ moduleKey, phase }: ModulePlaceholderProps) {
  const t = await getTranslations(`modules.${moduleKey}`);
  const tc = await getTranslations("common");
  const highlights = t.raw("highlights") as string[];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
            <Badge variant="default">
              <Clock className="h-3 w-3" />
              {tc("phaseBadge", { phase })}
            </Badge>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            {tc("backToDashboard")}
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tc("comingSoon")}</CardTitle>
          <CardDescription>{t("phaseNote")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-lg border border-border bg-[#141923] px-3.5 py-3 text-xs leading-relaxed text-foreground/90"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
