import { Hono } from 'hono';
import { redis, settings } from '@devvit/web/server';
import type {
  OnAppUpgradeRequest,
  OnPostSubmitRequest,
  OnPostUpdateRequest,
  TriggerResponse,
} from '@devvit/web/shared';
import { AnalyzePostRequestDto } from '../../application/dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostService } from '../../application/services/AnalyzePostService.ts';
import { DevvitModeratorActionExecutor } from '../../infrastructure/reddit/DevvitModeratorActionExecutor.ts';
import { DevvitPostReader } from '../../infrastructure/reddit/DevvitPostReader.ts';
import { StubLanguageDetectorAdapter } from '../../infrastructure/language/StubLanguageDetectorAdapter.ts';
import { StubTranslatorAdapter } from '../../infrastructure/language/StubTranslatorAdapter.ts';
import { DevvitRuleRepository } from '../../infrastructure/storage/DevvitRuleRepository.ts';
import {
  DevvitRuleSettingsMigration,
  initializationMarkerKeyFor,
} from '../../infrastructure/storage/DevvitRuleSettingsMigration.ts';

export const triggers = new Hono();

const repository = new DevvitRuleRepository();
const migration = new DevvitRuleSettingsMigration(repository, {
  hasMarker: async (subredditName) =>
    (await redis.get(initializationMarkerKeyFor(subredditName))) !== undefined,
  setMarker: async (subredditName) => {
    await redis.set(initializationMarkerKeyFor(subredditName), 'initialized', { nx: true });
  },
});

export interface AppUpgradeMigration {
  migrate(subredditName: string | undefined, rulesJson: string | undefined): Promise<void>;
}

export interface AppUpgradeSettingsReader {
  get<T>(name: string): Promise<T | undefined>;
}

export interface AppUpgradeLogger {
  error(message: string, error?: unknown): void;
}

export const handleAppUpgrade = async (
  request: OnAppUpgradeRequest,
  migrationService: AppUpgradeMigration = migration,
  settingsReader: AppUpgradeSettingsReader = settings,
  logger: AppUpgradeLogger = console,
): Promise<void> => {
  const subredditName = request.subreddit?.name;
  if (subredditName === undefined) {
    await migrationService.migrate(undefined, undefined);
    return;
  }

  let rulesJson: string | undefined;
  try {
    rulesJson = await settingsReader.get<string>('rulesJson');
  } catch (error) {
    logger.error(`Failed to read rulesJson for subreddit "${subredditName}".`, error);
    return;
  }

  await migrationService.migrate(subredditName, rulesJson);
};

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

triggers.post('/app-upgrade', async (context) => {
  const request = await context.req.json<OnAppUpgradeRequest>();
  await handleAppUpgrade(request);
  return context.json<TriggerResponse>({});
});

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
