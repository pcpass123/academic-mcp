/**
 * 按论文题目生成相关检索入口；只拼链接，不抓取、不虚构文献。
 */
import {
  GOAL_LABELS,
  filterTopicRoutes,
  type ResearchDiscipline,
  type ResearchGoal,
} from "../lib/topic-research-routes.js";

export function suggestTopicQueries(title: string, discipline: ResearchDiscipline = "general") {
  const trimmed = title.trim();
  const groups = filterTopicRoutes({ title: trimmed, discipline });
  const mapGroup = (goal: ResearchGoal) =>
    groups[goal].map((item) => ({
      id: item.id,
      name: item.name,
      blurb: item.blurb,
      howTo: item.howTo,
      url: item.buildUrl(trimmed),
    }));

  return {
    title: trimmed,
    discipline,
    goalLabels: GOAL_LABELS,
    notice: "链接是按题目拼出的外站检索入口；不抓取全文、不虚构文献，检索结果请到对应站点核对。",
    groups: {
      related: mapGroup("related"),
      trend: mapGroup("trend"),
      scholar: mapGroup("scholar"),
    },
  };
}
