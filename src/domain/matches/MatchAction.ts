export type MatchAction =
  | { readonly type: 'report'; readonly config: { readonly reason: string } }
  | { readonly type: 'flair'; readonly config: { readonly flairId: string } }
  | { readonly type: 'remove'; readonly config: { readonly reason: string } }
  | { readonly type: 'lock'; readonly config: { readonly reason: string } };
