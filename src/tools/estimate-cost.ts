/**
 * 检测费用估算：计费字数口径、费率与官方入口。纯本地计算。
 */
import {
  DETECT_FEE_RATES,
  FEE_RATES_UPDATED,
  formatRateLabel,
  type DetectFeeRate,
} from "../lib/detect-fee-rates.js";
import { estimateFeeYuan } from "../lib/text-stats.js";

export interface CostEstimateItem {
  id: string;
  name: string;
  category: DetectFeeRate["category"];
  rateLabel: string;
  lowYuan: number;
  highYuan: number;
  note: string;
  officialUrl?: string;
  officialLabel?: string;
}

export interface CostEstimateResult {
  characters: number;
  feeRatesUpdated: string;
  notice: string;
  items: CostEstimateItem[];
  cnkiDoubleCheckYuan: number | null;
}

export function estimateCheckCost(characters: number): CostEstimateResult {
  const chars = Number.isFinite(characters) && characters > 0 ? Math.floor(characters) : 0;
  const items = DETECT_FEE_RATES.map((rate) => {
    const lowYuan = estimateFeeYuan(chars, rate.yuanPerThousand);
    const highYuan =
      rate.yuanPerThousandMax != null
        ? estimateFeeYuan(chars, rate.yuanPerThousandMax)
        : lowYuan;
    return {
      id: rate.id,
      name: rate.name,
      category: rate.category,
      rateLabel: formatRateLabel(rate),
      lowYuan,
      highYuan,
      note: rate.note,
      ...(rate.officialUrl ? { officialUrl: rate.officialUrl } : {}),
      ...(rate.officialLabel ? { officialLabel: rate.officialLabel } : {}),
    };
  });

  const cnkiPlagiarism = items.find((item) => item.id === "cnki-plagiarism");
  const cnkiAigc = items.find((item) => item.id === "cnki-aigc");
  const cnkiDoubleCheckYuan =
    cnkiPlagiarism && cnkiAigc
      ? Math.round((cnkiPlagiarism.lowYuan + cnkiAigc.lowYuan) * 100) / 100
      : null;

  return {
    characters: chars,
    feeRatesUpdated: FEE_RATES_UPDATED,
    notice: "估算结果仅供参考；学校和平台的套餐、活动价不同，下单与核价以各平台官网当期公示及学校通知为准。",
    items,
    cnkiDoubleCheckYuan,
  };
}
