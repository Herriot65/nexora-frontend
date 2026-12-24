import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import SelectField from "@/components/ui/select-field";
import { fieldTypeChoices, OPTION_FIELD_TYPES, fieldConfig } from "@/lib/tradeCustomFields";
import { withTypeIcons } from "./fieldTypeIcons";
import FieldTypeSettings from "./FieldTypeSettings";

/** The type part of Edit property: the field's type, its settings and, for a new choice list, its first options. */
export default function FieldTypeEditor({ definition, value, onChange, lost, builtIn = false }) {
  useLanguage();
  const { type, config, options } = value;
  const changed = type !== definition.field_type;
  const needsOptions = changed && OPTION_FIELD_TYPES.has(type) && !OPTION_FIELD_TYPES.has(definition.field_type);
  return <div className="space-y-3">
    <div className="space-y-1.5"><label htmlFor="edit-field-type" className="text-xs text-muted-foreground">{t("Field type")}</label>
      <SelectField translateOptions id="edit-field-type" label={t("Field type")} value={type} options={withTypeIcons(fieldTypeChoices(definition.field_type).filter(type => !builtIn || type.value !== "files"))} allowClear={false}
        onValueChange={next => onChange({ ...value, type: next, config: next === definition.field_type ? definition.config ?? {} : {} })} />
      {changed && !lost && <p className="text-[11px] text-muted-foreground">{t(builtIn ? "Values already saved on trades are copied into the new field. Charts that use this built-in field keep counting only the values saved before." : "Values already saved on trades are converted to the new type. You are asked first if some don't fit.")}</p>}
    </div>
    <FieldTypeSettings type={type} self={definition} config={fieldConfig({ field_type: type, config })} onChange={next => onChange({ ...value, config: { ...config, ...next } })} />
    {needsOptions && <div className="space-y-1.5"><label htmlFor="edit-field-options" className="text-xs text-muted-foreground">{t("Options")}</label>
      <textarea id="edit-field-options" rows={3} value={options} onChange={event => onChange({ ...value, options: event.target.value })} placeholder={"Trending\nRanging\nVolatile"}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/15" />
      <p className="text-[11px] text-muted-foreground">{t("One option per line, or separate with commas.")} {t("Values already used on trades are added for you.")}</p></div>}
    {lost > 0 && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
      {lost} {t(lost === 1 ? "trade has a value that doesn't fit this type." : "trades have a value that doesn't fit this type.")} {t(builtIn ? "Nothing has changed yet. Those trades start empty in the new field; their old values stay in the hidden built-in field." : "Nothing has changed yet. Continuing clears those values and can't be undone.")}
    </p>}
  </div>;
}
