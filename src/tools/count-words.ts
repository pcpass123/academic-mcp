/**
 * 统计字符、汉字、英文词、句子、段落与阅读时间。纯本地计算。
 */
import { analyzeText, type TextStats } from "../lib/text-stats.js";

export function countWords(text: string): TextStats & { notice: string } {
  return {
    ...analyzeText(text),
    notice: "本工具在本机统计文本，不上传文稿；统计口径与 PCPASS 官网的文稿字数统计一致。",
  };
}
