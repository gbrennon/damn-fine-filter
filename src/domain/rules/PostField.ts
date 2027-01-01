export const POST_FIELDS = {
  TITLE: 'title',
  BODY: 'body',
  TITLE_AND_BODY: 'title-and-body',
} as const;

export type PostField = (typeof POST_FIELDS)[keyof typeof POST_FIELDS];

export interface ContentSelection {
  readonly postField: PostField;
}
