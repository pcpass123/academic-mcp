/**
 * 文本统计：对齐 charactercalculator 常用项 + 后端 WordCountResult 计费口径。
 * 计费字数 = 汉字 + 英文词 + 标点 + 数字（与 frontend-service WordCountResult.totalCount 一致）。
 */

export interface TextStats {
  /** 含空格的总字符数 */
  charsWithSpaces: number;
  /** 不含空白字符的字符数 */
  charsWithoutSpaces: number;
  /** 英文词 + 连续汉字段近似「词」 */
  words: number;
  uniqueWords: number;
  sentences: number;
  paragraphs: number;
  /** 预估阅读分钟数（约 400 汉字/分钟 + 英文词折算） */
  readingMinutes: number;
  chineseCharCount: number;
  englishWordCount: number;
  punctuationCount: number;
  numberCount: number;
  otherCharCount: number;
  /** 知网/站内计费常用合计 */
  billingCount: number;
}

const EMPTY: TextStats = {
  charsWithSpaces: 0,
  charsWithoutSpaces: 0,
  words: 0,
  uniqueWords: 0,
  sentences: 0,
  paragraphs: 0,
  readingMinutes: 0,
  chineseCharCount: 0,
  englishWordCount: 0,
  punctuationCount: 0,
  numberCount: 0,
  otherCharCount: 0,
  billingCount: 0,
};

function countMatches(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

/** 对齐 WordCountResult.countWordsDetailed */
export function countBillingDetailed(text: string): Pick<
  TextStats,
  | "chineseCharCount"
  | "englishWordCount"
  | "punctuationCount"
  | "numberCount"
  | "otherCharCount"
  | "billingCount"
> {
  if (!text) {
    return {
      chineseCharCount: 0,
      englishWordCount: 0,
      punctuationCount: 0,
      numberCount: 0,
      otherCharCount: 0,
      billingCount: 0,
    };
  }

  const chineseCharCount = countMatches(text, /[\u4E00-\u9FFF]/g);
  const englishWordCount = countMatches(text, /\b[a-zA-Z]+\b/g);
  const punctuationCount = countMatches(text, /[\p{P}\u3000-\u303F\uFF00-\uFFEF]/gu);
  const numberCount = countMatches(text, /[0-9]/g);
  const englishCharCount = countMatches(text, /[a-zA-Z]/g);
  const otherCharCount = Math.max(
    0,
    text.length - chineseCharCount - englishCharCount - punctuationCount - numberCount,
  );
  const billingCount =
    chineseCharCount + englishWordCount + punctuationCount + numberCount;

  return {
    chineseCharCount,
    englishWordCount,
    punctuationCount,
    numberCount,
    otherCharCount,
    billingCount,
  };
}

export function analyzeText(raw: string): TextStats {
  if (!raw) return { ...EMPTY };

  const text = raw;
  const trimmed = text.trim();
  if (!trimmed) return { ...EMPTY };

  const billing = countBillingDetailed(trimmed);
  const charsWithSpaces = text.length;
  const charsWithoutSpaces = text.replace(/\s/g, "").length;

  const englishWords = trimmed.match(/\b[a-zA-Z]+\b/g) ?? [];
  const chineseSegments = trimmed.match(/[\u4E00-\u9FFF]+/g) ?? [];
  const words = englishWords.length + chineseSegments.length;

  const unique = new Set<string>();
  for (const w of englishWords) unique.add(w.toLowerCase());
  for (const seg of chineseSegments) {
    for (let i = 0; i < seg.length; i++) unique.add(seg[i]!);
  }

  const sentences = Math.max(
    1,
    countMatches(trimmed, /[^.!?。！？…]+[.!?。！？…]+|[^.!?。！？…]+$/g),
  );
  const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length || 1;

  const readingUnits = billing.chineseCharCount + billing.englishWordCount * 5;
  const readingMinutes = Math.max(1, Math.ceil(readingUnits / 400));

  return {
    charsWithSpaces,
    charsWithoutSpaces,
    words,
    uniqueWords: unique.size,
    sentences,
    paragraphs,
    readingMinutes: trimmed ? readingMinutes : 0,
    ...billing,
  };
}

/** 按千字符向上取整计费 */
export function estimateFeeYuan(billingCount: number, yuanPerThousand: number): number {
  if (billingCount <= 0 || yuanPerThousand <= 0) return 0;
  const blocks = Math.ceil(billingCount / 1000);
  return Math.round(blocks * yuanPerThousand * 100) / 100;
}
