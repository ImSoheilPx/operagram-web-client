import type {AccountEmojiStatuses, EmojiStatus} from '@layer';

export type CollectiblePickerItem = {
  docId: DocId,
  payload: EmojiStatus.emojiStatusCollectible
};

/** The account's wearable collectible gifts: one picker cell per gift, each carrying its own status. */
export function collectiblePickerItems(emojiStatuses: AccountEmojiStatuses): CollectiblePickerItem[] {
  const items: CollectiblePickerItem[] = [];
  if(emojiStatuses._ !== 'account.emojiStatuses') {
    return items;
  }

  for(const status of emojiStatuses.statuses) {
    if(status._ !== 'emojiStatusCollectible' || !status.document_id) {
      continue;
    }

    items.push({docId: status.document_id as DocId, payload: status});
  }

  return items;
}

/**
 * The collectible behind a clicked cell: the payload travels with the cell itself, because several
 * gifts can share one model document - the document id alone cannot tell them apart and is only a
 * fallback for cells made without a payload.
 */
export function clickedCollectible(
  emoji: {docId?: DocId, payload?: unknown, emoji?: string},
  byDocId: Map<string, EmojiStatus.emojiStatusCollectible>
): EmojiStatus.emojiStatusCollectible | undefined {
  const payload = emoji.payload;
  if(payload && (payload as EmojiStatus.emojiStatusCollectible)._ === 'emojiStatusCollectible') {
    return payload as EmojiStatus.emojiStatusCollectible;
  }

  if(emoji.docId !== undefined) {
    return byDocId.get(String(emoji.docId));
  }

  return undefined;
}
