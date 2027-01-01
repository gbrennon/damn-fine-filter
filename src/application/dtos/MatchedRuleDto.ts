export class MatchedRuleDto {
  public readonly ruleIdentifier!: string;
  public readonly ruleDisplayName!: string;
  public readonly matchedText!: string;
  public readonly actions!: readonly {
    readonly type: string;
    readonly config: Readonly<Record<string, string>>;
  }[];

  public static create(
    ruleIdentifier: string,
    ruleDisplayName: string,
    matchedText: string,
    actions: readonly {
      readonly type: string;
      readonly config: Readonly<Record<string, string>>;
    }[],
  ): MatchedRuleDto {
    const match = Object.create(MatchedRuleDto.prototype) as MatchedRuleDto;
    Object.assign(match, {
      ruleIdentifier,
      ruleDisplayName,
      matchedText,
      actions: [...actions],
    });
    return match;
  }
}
