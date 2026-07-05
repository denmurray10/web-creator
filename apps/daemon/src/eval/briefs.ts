import type { EvalBrief } from '@open-design/contracts';

// Canonical briefs to generate against when comparing runs. Keeping the brief
// set fixed is what makes an A/B (stock vs fork, reasoning off vs max, model A
// vs B) a like-for-like comparison rather than an anecdote. They intentionally
// span common web-design shapes and difficulty, and carry no visual direction
// so the pipeline's own decisions — not the brief — drive the output.

export const EVAL_BRIEFS: EvalBrief[] = [
  {
    id: 'saas-landing',
    title: 'SaaS landing page',
    category: 'landing',
    prompt:
      'Design a landing page for a team knowledge-base SaaS aimed at operations leads. It should communicate the core value, show the product, cover pricing tiers, and drive a free-trial signup.',
  },
  {
    id: 'pricing-page',
    title: 'Pricing page',
    category: 'landing',
    prompt:
      'Design a pricing page with three plans (a free tier, a team tier, an enterprise tier), a feature-comparison table, and an FAQ. Make the recommended plan clear.',
  },
  {
    id: 'analytics-dashboard',
    title: 'Analytics dashboard',
    category: 'app',
    prompt:
      'Design a desktop analytics dashboard for a subscription product: KPI summary cards, a primary trend chart, a breakdown table, and a filter/date-range control. Prioritise scannability.',
  },
  {
    id: 'mobile-onboarding',
    title: 'Mobile onboarding flow',
    category: 'mobile',
    prompt:
      'Design a 3-screen mobile onboarding flow for a fitness-tracking app: set a goal, connect a data source, and see the first meaningful result. Frame for handheld viewports.',
  },
  {
    id: 'marketing-blog',
    title: 'Long-form article page',
    category: 'content',
    prompt:
      'Design a long-form article/blog reading page with a strong header, comfortable body typography, pull quotes, an author block, and related links. Optimise for reading comfort.',
  },
];

export function listEvalBriefs(): EvalBrief[] {
  return EVAL_BRIEFS.map((b) => ({ ...b }));
}
