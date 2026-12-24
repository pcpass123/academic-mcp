/**
 * 官方/公开渠道常见检测单价（元/千字符）。
 * 标注「参考」的条目会随官网调整，页面须提示以官方为准。
 */

export type FeeRateKind = "exact" | "reference";

export interface DetectFeeRate {
  id: string;
  name: string;
  yuanPerThousand: number;
  /** 区间展示用（参考价） */
  yuanPerThousandMax?: number;
  kind: FeeRateKind;
  note: string;
  category: "plagiarism" | "aigc";
  /** 对应官方入口（下单/核价以官网为准） */
  officialUrl?: string;
  officialLabel?: string;
}

/** 官方网站索引：费用页展示用，去重后的入口清单 */
export interface OfficialDetectSite {
  id: string;
  name: string;
  url: string;
  blurb: string;
}

export const OFFICIAL_DETECT_SITES: OfficialDetectSite[] = [
  {
    id: "cnki-cx",
    name: "知网个人查重",
    url: "https://cx.cnki.net/",
    blurb: "中国知网个人查重入口（cx.cnki.net）",
  },
  {
    id: "cnki-check",
    name: "知网检测服务",
    url: "https://check.cnki.net/",
    blurb: "知网检测服务门户（含查重 / AIGC 等产品线）",
  },
  {
    id: "vip-vpcs",
    name: "维普论文检测",
    url: "https://vpcs.fanyu.com/",
    blurb: "维普文稿检测系统（原 cqvip 检测入口常跳转至此）",
  },
  {
    id: "wanfang-check",
    name: "万方检测服务",
    url: "https://check.wanfangdata.com.cn/",
    blurb: "万方数据文稿检测服务",
  },
  {
    id: "gezida",
    name: "格子达",
    url: "https://www.gezida.com/",
    blurb: "部分高校指定的 AIGC / 查重检测平台",
  },
];

export const DETECT_FEE_RATES: DetectFeeRate[] = [
  {
    id: "cnki-plagiarism",
    name: "知网个人查重",
    yuanPerThousand: 1.5,
    kind: "reference",
    note: "cx.cnki.net 官网当期价（站内已核对）",
    category: "plagiarism",
    officialUrl: "https://cx.cnki.net/",
    officialLabel: "cx.cnki.net",
  },
  {
    id: "cnki-aigc",
    name: "知网 AIGC 检测",
    yuanPerThousand: 2.0,
    kind: "reference",
    note: "知网个人 AIGC 官网当期价（站内已核对）",
    category: "aigc",
    officialUrl: "https://check.cnki.net/",
    officialLabel: "check.cnki.net",
  },
  {
    id: "vip-plagiarism",
    name: "维普查重（参考）",
    yuanPerThousand: 1.0,
    yuanPerThousandMax: 2.0,
    kind: "reference",
    note: "产品线较多，以维普官网当期价为准",
    category: "plagiarism",
    officialUrl: "https://vpcs.fanyu.com/",
    officialLabel: "vpcs.fanyu.com",
  },
  {
    id: "wanfang-plagiarism",
    name: "万方查重（参考）",
    yuanPerThousand: 0.8,
    yuanPerThousandMax: 1.5,
    kind: "reference",
    note: "套餐与篇次计费并存，以万方官网为准",
    category: "plagiarism",
    officialUrl: "https://check.wanfangdata.com.cn/",
    officialLabel: "check.wanfangdata.com.cn",
  },
];

export const FEE_RATES_UPDATED = "2026-08";

export function formatRateLabel(rate: DetectFeeRate): string {
  if (rate.yuanPerThousandMax != null && rate.yuanPerThousandMax !== rate.yuanPerThousand) {
    return `${rate.yuanPerThousand}～${rate.yuanPerThousandMax} 元/千字符`;
  }
  return `${rate.yuanPerThousand} 元/千字符`;
}
