import { InvalidRuleError } from '../errors/InvalidRuleError.ts';

export class PostField {
  private static readonly TITLE_VALUE = 'title';
  private static readonly BODY_VALUE = 'body';
  private static readonly TITLE_AND_BODY_VALUE = 'title-and-body';

  public static readonly TITLE = PostField.create(PostField.TITLE_VALUE);
  public static readonly BODY = PostField.create(PostField.BODY_VALUE);
  public static readonly TITLE_AND_BODY = PostField.create(PostField.TITLE_AND_BODY_VALUE);

  public readonly value!: string;

  public static create(value: string): PostField {
    if (
      value !== PostField.TITLE_VALUE &&
      value !== PostField.BODY_VALUE &&
      value !== PostField.TITLE_AND_BODY_VALUE
    ) {
      throw new InvalidRuleError('A rule requires a supported post field');
    }

    const postField = Object.create(PostField.prototype) as PostField;
    Object.assign(postField, { value });
    return postField;
  }

  public matchesField(otherField: PostField): boolean {
    return this.value === otherField.value;
  }
}
