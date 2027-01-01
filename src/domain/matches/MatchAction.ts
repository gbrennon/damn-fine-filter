export class MatchAction {
  public readonly type!: string;
  public readonly config!: Readonly<Record<string, string>>;

  public static createReportAction(reason: string): MatchAction {
    return MatchAction.createAction('report', { reason });
  }

  public static createFlairAction(flairId: string): MatchAction {
    return MatchAction.createAction('flair', { flairId });
  }

  public static createRemoveAction(reason: string): MatchAction {
    return MatchAction.createAction('remove', { reason });
  }

  public static createLockAction(reason: string): MatchAction {
    return MatchAction.createAction('lock', { reason });
  }

  private static createAction(type: string, config: Readonly<Record<string, string>>): MatchAction {
    const action = Object.create(MatchAction.prototype) as MatchAction;
    Object.assign(action, { type, config });
    return action;
  }
}
