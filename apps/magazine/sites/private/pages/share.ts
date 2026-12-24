import type { APIRoute } from 'astro';
import { ShareDecisionSchema } from '@/lib/api-contracts';
import { home, openLibrary } from '@server/storage/database';
import { change, ShareConflictError } from '@server/storage/sharing';
import { readJsonBody } from '../request';

export const POST: APIRoute = async ({ request }) => {
  const body = await readJsonBody(request);
  if (!body.ok) return new Response(body.message, { status: body.status });
  const parsed = ShareDecisionSchema.safeParse(body.data);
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
    if (error instanceof ShareConflictError) {
      return new Response(error.message, { status: 409 });
    }
    console.warn('共享设置保存失败', error instanceof Error ? error.message : String(error));
    return new Response('共享设置未保存，请检查阅读库或图片后重试', { status: 503 });
  }
};
