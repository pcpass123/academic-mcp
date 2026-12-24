import { describe, expect, it } from "vitest";
import { countWords } from "../src/tools/count-words.js";

describe("count_words（与官网 analyzeText 同输入同输出）", () => {
  it("混合中文、英文、数字与标点", () => {
    expect(countWords("论文 AI 检测 2026.")).toMatchObject({
      charsWithSpaces: 14,
      charsWithoutSpaces: 11,
      words: 3,
      uniqueWords: 5,
      sentences: 1,
      paragraphs: 1,
      readingMinutes: 1,
      chineseCharCount: 4,
      englishWordCount: 1,
      punctuationCount: 1,
      numberCount: 4,
      otherCharCount: 3,
      billingCount: 10,
    });
  });

  it("英文与中文分段，计费字数不含英文的每个字母", () => {
    expect(countWords("Hello world.\n\n第二段！")).toMatchObject({
      charsWithSpaces: 18,
      charsWithoutSpaces: 15,
      words: 3,
      sentences: 2,
      paragraphs: 2,
      englishWordCount: 2,
      chineseCharCount: 3,
      punctuationCount: 2,
      billingCount: 7,
    });
  });

  it("空文本与纯空白返回 0", () => {
    expect(countWords("")).toMatchObject({
      charsWithSpaces: 0,
      words: 0,
      sentences: 0,
      paragraphs: 0,
      readingMinutes: 0,
      billingCount: 0,
    });
    expect(countWords("   ")).toMatchObject({
      charsWithSpaces: 0,
      charsWithoutSpaces: 0,
      billingCount: 0,
    });
  });

  it("中文句式与段落拆分", () => {
    expect(countWords("第一段。\n\n\n第二段？")).toMatchObject({
      charsWithSpaces: 11,
      charsWithoutSpaces: 8,
      words: 2,
      sentences: 2,
      paragraphs: 2,
      chineseCharCount: 6,
      punctuationCount: 2,
      billingCount: 8,
    });
  });
});
