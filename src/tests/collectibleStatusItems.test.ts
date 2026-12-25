import {describe, expect, it} from 'vitest';
import type {AccountEmojiStatuses, EmojiStatus} from '@layer';
import {clickedCollectible, collectiblePickerItems} from '@helpers/collectibleStatusItems';

/*
 * Several gifts can share one model document (three "Money Safe" gifts wear the same emoji), so the
 * picker must keep one cell per gift - each carrying its own collectible status - and a click must
 * resolve to the cell's own gift, not to whichever gift was met first with that document id.
 */

const collectible = (over: Partial<EmojiStatus.emojiStatusCollectible>): EmojiStatus.emojiStatusCollectible => ({
  _: 'emojiStatusCollectible',
  collectible_id: '1',
  document_id: '11',
  title: 'Money Safe',
  slug: 'safe-1',
  pattern_document_id: '21',
  center_color: 0,
  edge_color: 0,
  pattern_color: 0,
  text_color: 0,
  ...over
});

describe('collectiblePickerItems', () => {
  it('keeps one cell per gift, even when gifts share a model document', () => {
    const plain: EmojiStatus = {_: 'emojiStatus', document_id: '12'};
    const statuses: EmojiStatus[] = [
      collectible({collectible_id: '1', document_id: '11', slug: 'safe-1'}),
      plain,
      collectible({collectible_id: '2', document_id: 0, slug: 'safe-2'}),
      collectible({collectible_id: '3', document_id: '11', slug: 'safe-3'})
    ];

    const items = collectiblePickerItems({
      _: 'account.emojiStatuses',
      hash: 0,
      statuses
    } as AccountEmojiStatuses);

    expect(items.map((item) => item.payload.slug)).toEqual(['safe-1', 'safe-3']);
    expect(items.every((item) => item.docId === '11')).toBe(true);
    expect(items[1].payload.collectible_id).toBe('3');
  });

  it('answers nothing when the server answers not-modified', () => {
    expect(collectiblePickerItems({_: 'account.emojiStatusesNotModified'} as AccountEmojiStatuses)).toEqual([]);
  });
});

describe('clickedCollectible', () => {
  const byDocId = new Map([
    ['11', collectible({collectible_id: '1', slug: 'safe-1'})]
  ]);

  it('is the clicked cell\u2019s own gift, not the first gift with the same document', () => {
    const clicked = clickedCollectible(
      {docId: '11', payload: collectible({collectible_id: '3', slug: 'safe-3'})},
      byDocId
    );
    expect(clicked?.slug).toBe('safe-3');
  });

  it('falls back to the document map for cells without a payload', () => {
    expect(clickedCollectible({docId: '11'}, byDocId)?.slug).toBe('safe-1');
  });

  it('answers nothing without a payload and an unknown document', () => {
    expect(clickedCollectible({docId: '404'}, byDocId)).toBeUndefined();
    expect(clickedCollectible({emoji: '\u2b50'}, byDocId)).toBeUndefined();
  });
});
