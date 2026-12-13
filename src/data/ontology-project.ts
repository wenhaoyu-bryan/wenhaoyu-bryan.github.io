const site = "https://wenhaoyu-bryan.github.io/Prompt-to-Ontology/";
export const ontologyRepo =
  "https://github.com/wenhaoyu-bryan/Prompt-to-Ontology";

export const ontologyProject = {
  en: {
    description:
      "An independent open-source workbench for exploring agent-native ontology design. Try a retail return, change the policy in a draft, and trace the decision to the original records.",
    demo: site + "#demo",
    action: "Try the returns demo",
    caseStudy: "Read the product case study",
  },
  zh: {
    description:
      "一个探索 Agent 原生本体设计的独立开源工作台。用一笔零售退货试算政策变更，并把判定追溯到原始记录。",
    demo: site + "zh/#demo",
    action: "试玩退货判定",
    caseStudy: "查看产品设计案例",
  },
} as const;
