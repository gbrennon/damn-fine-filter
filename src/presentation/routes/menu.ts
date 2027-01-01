import { reddit } from '@devvit/web/server';
import { Hono } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';

type CreateCustomPost = () => Promise<NonNullable<UiResponse['navigateTo']>>;

const createCustomPost = async (): Promise<NonNullable<UiResponse['navigateTo']>> =>
  reddit.submitCustomPost({
    title: 'Configure Damn Fine Filter rules',
    entry: 'default',
  });

export const createMenu = (submitPost: CreateCustomPost = createCustomPost): Hono => {
  const menu = new Hono();

  menu.post('/configure-rules', async (context) => {
    await context.req.json<MenuItemRequest>();
    const post = await submitPost();
    return context.json<UiResponse>({ navigateTo: post });
  });

  return menu;
};

export const menu = createMenu();
