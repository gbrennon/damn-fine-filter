export interface PostContent {
  readonly postId: string;
  readonly subredditName: string;
  readonly title: string;
  readonly body: string;
  readonly detectedLanguage?: string;
}
