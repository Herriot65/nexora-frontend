import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function ChartCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}) {
  useLanguage();
  return (
    <Card
      className={cn(
        "border-hairline bg-surface-card shadow-none",
        className
      )}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-[14px] font-medium">{t(title)}</CardTitle>
          {description && (
            <CardDescription className="text-[12px] leading-5 text-ink-muted">{t(description)}</CardDescription>
          )}
        </div>
        {action}
      </CardHeader>
      <CardContent className={cn("min-h-[180px]", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
