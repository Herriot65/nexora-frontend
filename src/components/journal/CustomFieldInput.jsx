import { ExternalLink, Star } from "lucide-react";
import RichNotesEditor from "@/components/notes/RichNotesInput";
import CustomImagesField from "./CustomImagesField";
import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import DateTimePicker from "@/components/ui/date-time-picker";
import OptionCombobox from "./OptionCombobox";
import { useContext } from "react";
import { useWatch } from "react-hook-form";
import { archivedChoices, computeFormula, fitsFieldType, fieldConfig, formatCustomValue, optionId, optionLabel } from "@/lib/tradeCustomFields";
import { CustomFieldContext } from "./customFieldContext";

// Picker values are "YYYY-MM-DDTHH:MM:SS"; a Date field stores "YYYY-MM-DD", or "YYYY-MM-DDTHH:MM" with a time.
const toPicker = value => !value ? "" : value.length === 10 ? `${value}T00:00:00` : `${value.slice(0, 16)}:00`;
const fromPicker = (value, withTime) => !value ? null : withTime ? value.slice(0, 16) : value.slice(0, 10);

function StarRating({ value, onChange, label }) {
  return <div role="radiogroup" aria-label={label} className="flex h-10 items-center gap-0.5">
    {[1, 2, 3, 4, 5].map(star => <button key={star} type="button" role="radio" aria-checked={value === star} aria-label={`${star} / 5`}
      onClick={() => onChange(value === star ? null : star)} className="rounded p-1 text-zinc-600 transition-colors hover:text-amber-300">
      <Star className={`size-5 ${value >= star ? "fill-amber-400 text-amber-400" : ""}`} />
    </button>)}
  </div>;
}

// A formula reads the form as it is now, so its result follows each edit.
function FormulaValue({ definition, control, label }) {
  const { fields } = useContext(CustomFieldContext);
  const values = useWatch({ control });
  const text = formatCustomValue(definition, computeFormula(definition, values ?? {}, fields.length ? fields : [definition]));
  return <output aria-label={label} title={fieldConfig(definition).expression} className="flex min-h-10 items-center px-1 text-sm tabular-nums text-zinc-200">
    {text || <span className="text-zinc-500">{"—"}</span>}
  </output>;
}

/** One custom field's control in the trade form, drawn for its type. */
export default function CustomFieldInput({ definition, field: formField, props, onUpdateOptions, onUpdateConfig, control }) {
  useLanguage();
  const field = fitsFieldType(definition.field_type, formField.value) ? formField : { ...formField, value: undefined };
  const config = fieldConfig(definition);
  const options = definition.options ?? [];
  const optionHandlers = onUpdateOptions ? {
    onCreate: next => onUpdateOptions(definition.id, [...options, next]),
    onUpdate: (old, next) => onUpdateOptions(definition.id, options.map(option => option === old ? next : option)),
    onDelete: next => onUpdateOptions(definition.id, options.filter(option => option !== next)),
    onRestore: label => onUpdateOptions(definition.id, [...options, label]),
  } : {};
  const input = "h-10 border-zinc-800 bg-zinc-900/60 text-sm focus-visible:ring-zinc-400/40";
  switch (definition.field_type) {
    case "select":
      return <OptionCombobox {...props} label={definition.label} value={optionLabel(definition, field.value)} onChange={label => field.onChange(optionId(definition, label))}
        options={options} placeholder={t("Select an option")} archived={archivedChoices(definition)} {...optionHandlers} />;
    case "multiselect": {
      const selected = (Array.isArray(field.value) ? field.value : []).map(item => optionLabel(definition, item));
      return <OptionCombobox {...props} multiple label={definition.label} value={selected} onChange={labels => field.onChange((labels ?? []).map(label => optionId(definition, label)))}
        options={options} placeholder={t("Select options")} archived={archivedChoices(definition)} {...optionHandlers} />;
    }
    case "boolean":
      return <div className="flex h-10 items-center"><Checkbox {...props} checked={field.value === true}
        onChange={event => field.onChange(event.target.checked)} /></div>;
    case "rating":
      if (config.style === "stars") return <StarRating label={definition.label} value={Number(field.value) || 0} onChange={value => field.onChange(value)} />;
      return <div className="relative"><Input {...props} type="number" inputMode="decimal" min={0} max={10} step={0.5} placeholder="EMPTY" value={field.value ?? ""}
        onChange={event => field.onChange(event.target.value === "" ? null : Number(event.target.value))} className={`${input} pr-12`} />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500">/ 10</span></div>;
    case "date":
      return <DateTimePicker {...props} label={definition.label} value={toPicker(field.value)} withTime={config.time}
        onChange={value => field.onChange(fromPicker(value, config.time))}
        includeTime={onUpdateConfig ? { value: config.time, onChange: time => onUpdateConfig(definition.id, { time }) } : undefined} />;
    case "number": {
      const prefix = config.format === "currency" ? "$" : "", suffix = config.format === "percent" ? "%" : config.format === "r" ? "R" : "";
      return <div className="relative">
        {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">{prefix}</span>}
        <Input {...props} type="number" inputMode="decimal" step={config.decimals ? 1 / 10 ** config.decimals : 1} placeholder="EMPTY" value={field.value ?? ""}
          onChange={event => field.onChange(event.target.value === "" ? null : Number(event.target.value))} className={`${input} ${prefix ? "pl-6" : ""} ${suffix ? "pr-8" : ""}`} />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">{suffix}</span>}
      </div>;
    }
    case "url": {
      const safe = typeof field.value === "string" && /^https?:\/\//i.test(field.value);
      return <div className="relative"><Input {...props} type="url" inputMode="url" placeholder="https://" maxLength={2000} value={field.value ?? ""}
        onChange={event => field.onChange(event.target.value.trim() === "" ? null : event.target.value.trim())} className={`${input} ${safe ? "pr-10" : ""}`} />
        {safe && <a href={field.value} target="_blank" rel="noopener noreferrer" aria-label={`${t("Open link")}: ${definition.label}`} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-100"><ExternalLink className="size-4" /></a>}
      </div>;
    }
    case "longtext":
      return <RichNotesEditor label={definition.label} value={field.value && typeof field.value === "object" ? field.value : { type: "doc", content: [{ type: "paragraph" }] }}
        onChange={doc => field.onChange(doc)} stickyToolbar={false} />;
    case "formula":
      return <FormulaValue definition={definition} control={control} label={definition.label} />;
    case "files":
      return <CustomImagesField definition={definition} label={definition.label} value={field.value} onChange={field.onChange} />;
    default:
      return <Input {...props} placeholder="EMPTY" maxLength={2000} value={field.value ?? ""} onChange={event => field.onChange(event.target.value)} className={input} />;
  }
}
