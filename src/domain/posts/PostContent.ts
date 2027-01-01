export class PostContent {
  public readonly postId!: string;
  public readonly subredditName!: string;
  public readonly title!: string;
  public readonly body!: string;

  public static create(
    postId: string,
    subredditName: string,
    title: string,
    body: string,
  ): PostContent {
    const content = Object.create(PostContent.prototype) as PostContent;
    Object.assign(content, { postId, subredditName, title, body });
    return content;
  }
}
