export const ACTION_TYPES = {
  REPORT: 'report',
  FLAIR: 'flair',
  REMOVE: 'remove',
  LOCK: 'lock',
} as const;

export type MatchAction =
  | { readonly type: typeof ACTION_TYPES.REPORT; readonly config: { readonly reason: string } }
  | { readonly type: typeof ACTION_TYPES.FLAIR; readonly config: { readonly flairId: string } }
  | { readonly type: typeof ACTION_TYPES.REMOVE; readonly config: { readonly reason: string } }
  | { readonly type: typeof ACTION_TYPES.LOCK; readonly config: { readonly reason: string } };
