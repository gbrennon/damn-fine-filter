import { Hono } from 'hono';
import { AnalyzePostRequestDto } from '../../application/dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostService } from '../../application/services/AnalyzePostService.ts';
import { DevvitModeratorActionExecutor } from '../../infrastructure/reddit/DevvitModeratorActionExecutor.ts';
import { DevvitPostReader } from '../../infrastructure/reddit/DevvitPostReader.ts';
import { StubLanguageDetectorAdapter } from '../../infrastructure/language/StubLanguageDetectorAdapter.ts';
import { StubTranslatorAdapter } from '../../infrastructure/language/StubTranslatorAdapter.ts';
import { DevvitRuleRepository } from '../../infrastructure/storage/DevvitRuleRepository.ts';

export const analyze = new Hono();

const createService = (): AnalyzePostService =>
  new AnalyzePostService(
    new DevvitRuleRepository(),
    new DevvitPostReader(),
    new StubLanguageDetectorAdapter(),
    new StubTranslatorAdapter(),
    new DevvitModeratorActionExecutor(),
  );

analyze.post('/', async (context) => {
  const body = await context.req.json<{
    postId: string;
    subredditName: string;
    trigger?: string;
  }>();
  const response = await createService().execute(
    AnalyzePostRequestDto.create(body.postId, body.subredditName, body.trigger ?? 'manual'),
  );

  return context.json(response);
});
