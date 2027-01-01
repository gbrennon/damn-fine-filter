import { Hono } from 'hono';
import type { OnPostSubmitRequest, OnPostUpdateRequest, TriggerResponse } from '@devvit/web/shared';
import { AnalyzePostRequestDto } from '../../application/dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostService } from '../../application/services/AnalyzePostService.ts';
import { DevvitModeratorActionExecutor } from '../../infrastructure/reddit/DevvitModeratorActionExecutor.ts';
import { DevvitPostReader } from '../../infrastructure/reddit/DevvitPostReader.ts';
import { StubLanguageDetectorAdapter } from '../../infrastructure/language/StubLanguageDetectorAdapter.ts';
import { StubTranslatorAdapter } from '../../infrastructure/language/StubTranslatorAdapter.ts';
import { DevvitRuleRepository } from '../../infrastructure/storage/DevvitRuleRepository.ts';

export const triggers = new Hono();

const createService = (): AnalyzePostService =>
  new AnalyzePostService(
    new DevvitRuleRepository(),
    new DevvitPostReader(),
    new StubLanguageDetectorAdapter(),
    new StubTranslatorAdapter(),
    new DevvitModeratorActionExecutor(),
  );

const analyzeTriggerPost = async (
  postId: string | undefined,
  subredditName: string | undefined,
  trigger: string,
): Promise<void> => {
  if (postId === undefined || subredditName === undefined) return;
  await createService().execute(AnalyzePostRequestDto.create(postId, subredditName, trigger));
};

triggers.post('/post-submit', async (context) => {
  const request = await context.req.json<OnPostSubmitRequest>();
  await analyzeTriggerPost(request.post?.id, request.subreddit?.name, 'new');
  return context.json<TriggerResponse>({});
});

triggers.post('/post-update', async (context) => {
  const request = await context.req.json<OnPostUpdateRequest>();
  await analyzeTriggerPost(request.post?.id, request.subreddit?.name, 'edited');
  return context.json<TriggerResponse>({});
});
