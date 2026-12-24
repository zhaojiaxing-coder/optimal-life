import assert from 'node:assert/strict';
import { runSuite } from './helpers/assertions.js';
import { makeSampleCandidate } from './helpers/temp-env.js';
import { clusterAndDeduplicateCandidates } from '../src/selection/deduplicate.js';
import { scoreAndFilterClusters } from '../src/selection/score.js';

const today = new Date('2026-12-18T12:00:00Z');

function sample(publishedAt: string) {
  const [topic] = clusterAndDeduplicateCandidates(
    [
      makeSampleCandidate({
        sourceId: 'test_1',
        channelId: 'feed_1',
        originKind: 'search',
        channelName: 'Source',
        sourceType: 'community',
        title: 'AI tooling',
        snippet: 'New approach',
        publisher: 'Developer',
        author: 'Author',
        url: 'https://example.org/tool',
        publishedAt,
      }),
    ],
    [],
  );
  assert.ok(topic);
  return topic;
}

export async function runSelectionTests() {
  await runSuite('选稿规则', [
    {
      name: '当前规则保留两天内恰好 18 分的候选，超过两天不再享受近期加分',
      fn: () => {
        const exact = sample('2026-12-16T12:00:00Z');
        const older = sample('2026-12-16T11:59:59Z');
        assert.equal(scoreAndFilterClusters([exact], today)[0]?.score, 18);
        assert.deepEqual(scoreAndFilterClusters([older], today), []);
      },
    },
    {
      name: '高分也不能让转载成为独立证据，同一渠道至多占两条',
      fn: () => {
        const topic = sample('2026-12-18T00:00:00Z');
        topic.candidates[0]!.candidate.title = 'AI test review workflow';
        const topics = ['a', 'b', 'c'].map(eventKey => ({ ...topic, eventKey }));
        const selected = scoreAndFilterClusters(topics, today);
        assert.equal(selected.length, 2);
        assert.equal(selected[0]?.defaultVerdict, 'watch');
        assert.equal(selected[0]?.evidenceLevel, 'community_claim');
      },
    },
  ]);
}
