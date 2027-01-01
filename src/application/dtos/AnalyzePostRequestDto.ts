export class AnalyzePostRequestDto {
  public readonly postId!: string;
  public readonly subredditName!: string;
  public readonly trigger!: string;

  public static create(
    postId: string,
    subredditName: string,
    trigger: string,
  ): AnalyzePostRequestDto {
    const request = Object.create(AnalyzePostRequestDto.prototype) as AnalyzePostRequestDto;
    Object.assign(request, { postId, subredditName, trigger });
    return request;
  }
}
