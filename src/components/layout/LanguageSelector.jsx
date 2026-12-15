import { Select as SelectPrimitive } from "radix-ui";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANGUAGES } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";

export default function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();
  const selected = LANGUAGES.find((option) => option.value === language) ?? LANGUAGES[0];

  return (
    <SelectPrimitive.Root value={language} onValueChange={setLanguage}>
      <SelectPrimitive.Trigger
        aria-label={t("Select language")}
        title={`${t("Language")}: ${selected.label}`}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <Globe aria-hidden="true" className="size-3.5 shrink-0" />
        <SelectPrimitive.Value>{selected.code}</SelectPrimitive.Value>
        <SelectPrimitive.Icon><ChevronDown aria-hidden="true" className="size-3 shrink-0" /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[110] max-h-[min(280px,var(--radix-select-content-available-height))] min-w-[150px] overflow-hidden rounded-xl border border-border bg-background p-1 text-[13px] text-foreground shadow-xl"
        >
          <SelectPrimitive.Viewport>
            {LANGUAGES.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="relative flex min-h-9 cursor-default select-none items-center rounded-lg py-2 pl-8 pr-3 outline-none data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary"
              >
                <SelectPrimitive.ItemIndicator className="absolute left-2">
                  <Check aria-hidden="true" className="size-3.5" />
                </SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
