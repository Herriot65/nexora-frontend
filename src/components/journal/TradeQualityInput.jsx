import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import { useState } from "react";
import RatingInput from "./RatingInput";

// Trade score is stored out of 10; with stars on it is shown and picked as 0 to 5 stars.
export default function TradeQualityInput({value,onChange,onBlur,id,style="score"}) {
  useLanguage();
  const [editing,setEditing]=useState(false);
  const rated = value !== "" && value != null;
  const stars = style === "stars";
  if(!rated&&!editing)return <button data-empty type="button" aria-label={t("Set trade rating")} className="min-h-11 text-left text-sm text-zinc-500" onClick={()=>{setEditing(true);onChange(0);}}>EMPTY</button>;
  const score = rated ? Number(value) : 0;
  return <RatingInput id={id} stars={stars} label={stars?t("Trade quality stars"):t("Trade score")}
    value={stars?score/2:score} onBlur={onBlur}
    onChange={next=>onChange(next==null?null:Number((next*(stars?2:1)).toFixed(2)))}
    onClear={()=>{onChange(null);setEditing(false);}} clearLabel={t("Clear trade rating")}/>;
}
