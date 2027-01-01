import { context, reddit } from '@devvit/web/server';

export type ModeratorRequestContext = {
  subredditName: string;
  username: string | undefined;
};

type Moderator = {
  username?: string;
};

export const isSubredditModerator = async (
  requestContext: ModeratorRequestContext = {
    subredditName: context.subredditName,
    username: context.username,
  },
): Promise<boolean> => {
  if (requestContext.subredditName === '' || requestContext.username === undefined) {
    return false;
  }

  const moderators = (await reddit
    .getModerators({
      subredditName: requestContext.subredditName,
      username: requestContext.username,
    })
    .all()) as Moderator[];
  return moderators.some((moderator) => moderator.username === requestContext.username);
};
