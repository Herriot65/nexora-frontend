import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Select as SelectPrimitive } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const EMPTY = "__not_set__";

export default function SelectField({
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  allowClear = true,
  clearLabel = "Not set",
  label,
  className,
  translateOptions = false,
  showChevron = true,
  valueDisplay,
  ...triggerProps
}) {
  useLanguage();
  const selected = value == null ? "" : String(value);
  const optionLabel = (label) => translateOptions ? t(label) : label;
  return (
    <SelectPrimitive.Root
      value={selected || EMPTY}
      onValueChange={(next) => onValueChange(next === EMPTY ? "" : next)}
    >
      <SelectPrimitive.Trigger
        aria-label={label}
        {...triggerProps}
        className={cn(
          "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-background/50 px-3 text-left text-[13px] text-zinc-100 outline-none transition-colors hover:border-zinc-600 focus-visible:ring-2 focus-visible:border-primary/60 focus-visible:ring-primary/15 disabled:opacity-50 [&>span:first-child]:truncate",
          className,
        )}
      >
        <SelectPrimitive.Value>
          {valueDisplay ?? (selected ? (() => {
            const chosen = options.find((option) => String(typeof option === "object" ? option.value : option) === selected);
            const Icon = typeof chosen === "object" ? chosen.icon : null;
            return <span className="flex min-w-0 items-center gap-2">{Icon && <Icon className="size-3.5 shrink-0 text-zinc-500" aria-hidden="true" />}<span className="truncate">{optionLabel(chosen?.label ?? selected)}</span></span>;
          })() : (
            <span className="text-zinc-500">{t(placeholder)}</span>
          ))}
        </SelectPrimitive.Value>
        {showChevron && <SelectPrimitive.Icon>
          <ChevronDown className="size-3.5 shrink-0 text-zinc-500" />
        </SelectPrimitive.Icon>}
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[110] max-h-[min(280px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-[13px] text-zinc-200 shadow-xl"
        >
          {/* No Radix scroll arrows: they mount mid-scroll, which shifts the rows
              and snaps the list back to the highlighted option. */}
          <SelectPrimitive.Viewport className="select-field-viewport overscroll-contain">
            {(allowClear ? [{ value: EMPTY, label: t(clearLabel) }, ...options] : options).map(
              (option) => {
                const item = typeof option === "object" ? option : { value: option, label: option };
                return (
                  <SelectPrimitive.Item
                    key={item.value}
                    value={String(item.value)}
                    disabled={item.disabled}
                    className="relative flex min-h-9 cursor-default select-none items-center rounded-lg py-2 pl-8 pr-3 outline-none data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-40"
                  >
                    <SelectPrimitive.ItemIndicator className="absolute left-2">
                      <Check className="size-3.5" />
                    </SelectPrimitive.ItemIndicator>
                    {item.icon && <item.icon className="mr-2 size-3.5 shrink-0 text-zinc-500" aria-hidden="true" />}
                    <SelectPrimitive.ItemText>{optionLabel(item.label)}</SelectPrimitive.ItemText>
                  </SelectPrimitive.Item>
                );
              },
            )}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
