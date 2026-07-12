import { toEnglishDigits } from "./numberUtils";

export default function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "-";

  return toEnglishDigits(new Intl.NumberFormat("en-US").format(value));
}
