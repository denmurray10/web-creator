import type { Express } from 'express';
import type { EvalScoreResponse, EvalBriefsResponse } from '@open-design/contracts';
import type { RouteDeps } from '../server-context.js';
import { scoreArtifact } from '../eval/scorer.js';
import { listEvalBriefs } from '../eval/briefs.js';

export interface RegisterEvalRoutesDeps extends RouteDeps<'http'> {}

// Output-quality eval harness. Scores a generated HTML artifact against the
// deterministic rubric (apps/daemon/src/eval/scorer.ts) so prompt / model /
// skill changes can be A/B-compared. Maintainer/measurement surface: driven
// by `od eval`, no UI (comparing runs is a CLI/dev workflow).
export function registerEvalRoutes(app: Express, ctx: RegisterEvalRoutesDeps) {
  const { sendApiError } = ctx.http;

  app.post('/api/eval/score', (req, res) => {
    const html = (req.body ?? {}).html;
    if (typeof html !== 'string' || html.length === 0) {
      return sendApiError(res, 400, 'BAD_REQUEST', 'html (string) is required');
    }
    const body: EvalScoreResponse = { scorecard: scoreArtifact(html) };
    res.json(body);
  });

  app.get('/api/eval/briefs', (_req, res) => {
    const body: EvalBriefsResponse = { briefs: listEvalBriefs() };
    res.json(body);
  });
}
