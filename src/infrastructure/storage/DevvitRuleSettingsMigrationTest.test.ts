import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { StoredRule } from './DevvitRuleRepository.ts';
import { DevvitRuleSettingsMigration } from './DevvitRuleSettingsMigration.ts';

class FakeRuleRepository {
  public readonly readRequests: string[] = [];
  public readonly saveRequests: { subredditName: string; rules: readonly StoredRule[] }[] = [];
  public storedRules: readonly StoredRule[] = [];
  public readError: Error | undefined;
  public saveError: Error | undefined;

  public async readStoredRules(subredditName: string): Promise<readonly StoredRule[]> {
    this.readRequests.push(subredditName);
    if (this.readError !== undefined) {
      throw this.readError;
    }
    return this.storedRules;
  }

  public async saveStoredRules(subredditName: string, rules: readonly StoredRule[]): Promise<void> {
    if (this.saveError !== undefined) {
      throw this.saveError;
    }
    this.saveRequests.push({ subredditName, rules });
    this.storedRules = rules;
  }
}

class FakeMarkerStore {
  public readonly hasRequests: string[] = [];
  public readonly setRequests: string[] = [];
  public initialized = false;
  public hasError: Error | undefined;

  public async hasMarker(subredditName: string): Promise<boolean> {
    this.hasRequests.push(subredditName);
    if (this.hasError !== undefined) {
      throw this.hasError;
    }
    return this.initialized;
  }

  public async setMarker(subredditName: string): Promise<void> {
    this.setRequests.push(subredditName);
    this.initialized = true;
  }
}

class FakeLogger {
  public readonly messages: string[] = [];

  public error(message: string): void {
    this.messages.push(message);
  }
}

class DevvitRuleSettingsMigrationTest {
  public static registerTests(): void {
    void test('imports valid rules and marks the subreddit initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      const rules = [DevvitRuleSettingsMigrationTest.validRule()];

      await context.migration.migrate('Example', JSON.stringify(rules));

      assert.deepEqual(context.repository.saveRequests, [{ subredditName: 'Example', rules }]);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
    });

    void test('treats an empty setting as a successful no-op and marks it initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();

      await context.migration.migrate('Example', '');

      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
      assert.deepEqual(context.logger.messages, []);
    });

    void test('logs malformed JSON and marks the readable empty Redis migration terminal', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();

      await assert.doesNotReject(context.migration.migrate('Example', '{invalid'));

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
      assert.deepEqual(context.repository.saveRequests, []);
    });

    void test('logs invalid settings rules and marks the readable empty Redis migration terminal', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      const invalidRule = DevvitRuleSettingsMigrationTest.validRule();
      invalidRule.identity.identifier = '';

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([invalidRule])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
    });

    void test('logs repository read failures without marking the subreddit initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      context.repository.readError = new Error('Redis unavailable');

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });
    void test('logs marker read failures without reading or marking the subreddit initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      context.markerStore.hasError = new Error('Redis unavailable');

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /marker/i);
      assert.deepEqual(context.repository.readRequests, []);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });

    void test('logs repository save failures without marking the subreddit initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      context.repository.saveError = new Error('Redis unavailable');

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });

    void test('logs unknown action types and marks the readable empty Redis migration terminal', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      const invalidRule = DevvitRuleSettingsMigrationTest.validRule();
      invalidRule.matchActions[0]!.type = 'approve';

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([invalidRule])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
    });

    void test('does not overwrite existing Redis rules', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      context.repository.storedRules = [DevvitRuleSettingsMigrationTest.validRule()];

      await context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()]));

      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
    });
    void test('rejects non-boolean activation flags in settings and marks the readable empty Redis migration terminal', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      const invalidRule = DevvitRuleSettingsMigrationTest.validRule();
      invalidRule.activation.isEnabled = 'yes' as unknown as boolean;

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([invalidRule])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
    });

    void test('rejects non-array Redis data without saving or marking initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      context.repository.storedRules = {} as readonly StoredRule[];

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });

    void test('rejects malformed existing Redis rules without saving or marking initialized', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      const malformedRule = DevvitRuleSettingsMigrationTest.validRule();
      malformedRule.identity.identifier = '';
      context.repository.storedRules = [malformedRule];

      await assert.doesNotReject(
        context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()])),
      );

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /Example/);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });

    void test('does not read or overwrite when the initialization marker exists', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      context.markerStore.initialized = true;

      await context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()]));

      assert.deepEqual(context.repository.readRequests, []);
      assert.deepEqual(context.repository.saveRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });

    void test('does not import again after the first invocation', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();
      const rules = [DevvitRuleSettingsMigrationTest.validRule()];

      await context.migration.migrate('Example', JSON.stringify(rules));
      await context.migration.migrate('Example', JSON.stringify([DevvitRuleSettingsMigrationTest.validRule()]));

      assert.equal(context.repository.saveRequests.length, 1);
      assert.deepEqual(context.markerStore.setRequests, ['Example']);
    });

    void test('logs and returns successfully when the upgrade has no subreddit', async () => {
      const context = DevvitRuleSettingsMigrationTest.createContext();

      await assert.doesNotReject(context.migration.migrate(undefined, '[]'));

      assert.equal(context.logger.messages.length, 1);
      assert.match(context.logger.messages[0] ?? '', /subreddit/i);
      assert.deepEqual(context.repository.readRequests, []);
      assert.deepEqual(context.markerStore.setRequests, []);
    });
  }

  private static createContext(): {
    migration: DevvitRuleSettingsMigration;
    repository: FakeRuleRepository;
    markerStore: FakeMarkerStore;
    logger: FakeLogger;
  } {
    const repository = new FakeRuleRepository();
    const markerStore = new FakeMarkerStore();
    const logger = new FakeLogger();
    return {
      migration: new DevvitRuleSettingsMigration(repository, markerStore, logger),
      repository,
      markerStore,
      logger,
    };
  }

  private static validRule(): StoredRule {
    return {
      identity: { identifier: 'rule-1', displayName: 'Rule 1' },
      activation: { isEnabled: true, enabledTriggers: ['new'] },
      expression: {
        expressionText: 'spam',
        authoredLanguage: 'en',
        targetLanguage: 'en',
        shouldTranslateWhenLanguageDiffers: false,
      },
      postField: 'title',
      matchActions: [{ type: 'report', config: { reason: 'review' } }],
    };
  }
}

DevvitRuleSettingsMigrationTest.registerTests();
