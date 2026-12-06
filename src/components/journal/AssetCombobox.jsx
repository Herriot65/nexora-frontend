import { useLanguage } from "@/i18n/useLanguage";
import { translate as t } from "@/i18n/language";
import OptionCombobox from './OptionCombobox';
export default function AssetCombobox({onCreateAsset,onUpdateAsset,onDeleteAsset,...props}) {
  useLanguage();
  return <OptionCombobox {...props} label="Asset" placeholder={t("Select or type an asset…")} uppercase maxLength={50} onCreate={onCreateAsset} onUpdate={onUpdateAsset} onDelete={onDeleteAsset}/>;
}
