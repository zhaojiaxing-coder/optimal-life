import type { APIRoute } from 'astro';
import { home, openLibrary } from '../../src/storage/database';
import { change, decision } from '../../src/storage/sharing';

export const POST: APIRoute = async ({ request }) => {
  const parsed = decision.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response('请选择有效的作品版本', { status: 400 });
  try {
    const root = home();
    const db = openLibrary(root);
    try {
      change(db, root, parsed.data);
      return new Response(null, { status: 204 });
    } finally {
      db.close();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (
      /^(共享状态|需要逐张|请先|未找到作品|仅可|缺少本版本|正文|图片|内容已变化|请确认|没有可|存在无)/.test(
        message,
      )
    )
      return new Response(message, { status: 409 });
    return new Response('共享设置未保存，请检查阅读库或图片后重试', { status: 503 });
  }
};
