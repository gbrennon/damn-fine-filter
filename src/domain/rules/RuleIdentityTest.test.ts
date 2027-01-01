import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { RuleIdentity } from './RuleIdentity.ts';

class RuleIdentityTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new RuleIdentity() instanceof RuleIdentity);
    });

    void test('creates an identity with identifier and display name', () => {
      const identity = RuleIdentity.create('rule-1', 'Suspicious content');

      assert.equal(identity.identifier, 'rule-1');
      assert.equal(identity.displayName, 'Suspicious content');
    });

    void test('rejects an empty identifier', () => {
      assert.throws(() => RuleIdentity.create('', 'Name'), InvalidRuleError);
    });

    void test('rejects an empty display name', () => {
      assert.throws(() => RuleIdentity.create('rule-1', ''), InvalidRuleError);
    });
    void test('rejects a whitespace-only identifier', () => {
      assert.throws(() => RuleIdentity.create('   ', 'Name'), InvalidRuleError);
    });

    void test('rejects a whitespace-only display name', () => {
      assert.throws(() => RuleIdentity.create('rule-1', '   '), InvalidRuleError);
    });

  }
}

RuleIdentityTest.registerTests();
