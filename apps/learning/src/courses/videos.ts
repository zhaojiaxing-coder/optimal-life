import type { TopicVideoLink } from './types';

const series = {
  python: ['林粒粒呀', 'BV1Jgf6YvE8e'],
  pythonDetail: ['黑马程序员', 'BV1qW4y1a7fU'],
  pythonCopy: ['编程小盒说', 'BV1P14y1U7uv'],
  pool: ['死磕源代码', 'BV1ER4y1F7m3'],
  generator: ['DavyCloud', 'BV1ba411J7qS'],
  asyncio: ['Hucci写代码', 'BV157mFYEEkH'],
  fastapi: ['黑马程序员 · FastAPI', 'BV1zV2QBtE39'],
  go: ['七米老师', 'BV1ZJ411W7jG'],
  goDetail: ['刘丹冰', 'BV1gf4y1r79E'],
  goContext: ['枫枫知道', 'BV1ix4y1k721'],
  goHttp: ['80技术', 'BV1TK4y1a7ex'],
  gin: ['七米老师 · Gin', 'BV1gJ411p7xC'],
  html: ['pink 老师', 'BV14J4114768'],
  js: ['黑马程序员 · JS', 'BV1Y84y1L7Nn'],
  es6: ['小马哥', 'BV1ay4y1r78B'],
  eventLoop: ['技术蛋老师', 'BV1eQ4y1d7mE'],
  ts: ['尚硅谷 · TS', 'BV1Xy4y1v7S2'],
  vue: ['尚硅谷 · Vue 3', 'BV1Za4y1r7KE'],
  react: ['黑马程序员 · React', 'BV1ZB4y1Z7o8'],
} as const;

export function videoUrl(source: keyof typeof series): string {
  return `https://www.bilibili.com/video/${series[source][1]}/`;
}

export function videoPart(source: keyof typeof series, part: number, title: string): TopicVideoLink {
  const [teacher, bvid] = series[source];
  return {
    label: `${teacher} P${part} · ${title}`,
    url: `https://www.bilibili.com/video/${bvid}/?p=${part}`,
  };
}

// Only embed course links in the two formats used by the catalog.
export function playerUrl(url: string): string | null {
  const match = /^https:\/\/www\.bilibili\.com\/video\/(BV[0-9A-Za-z]{10})\/(?:\?p=([1-9]\d*))?$/.exec(url);
  if (!match) return null;
  return `https://player.bilibili.com/player.html?bvid=${match[1]}&p=${match[2] ?? '1'}&autoplay=1&danmaku=0`;
}
