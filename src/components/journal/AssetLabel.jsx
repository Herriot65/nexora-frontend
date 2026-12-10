import { assetSymbol } from "@/lib/analytics";

export default function AssetLabel({ asset, className = "" }) {
  const label = assetSymbol(asset);
  return <span className={`min-w-0 truncate ${className}`}>{label}</span>;
}
