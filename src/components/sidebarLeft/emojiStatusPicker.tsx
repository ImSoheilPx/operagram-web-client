import filterUnique from '@helpers/array/filterUnique';
import flatten from '@helpers/array/flatten';
import cloneDOMRect from '@helpers/dom/cloneDOMRect';
import {AccountEmojiStatuses, EmojiStatus} from '@layer';
import {AppManagers} from '@lib/managers';
import {EmoticonsDropdown} from '@components/emoticonsDropdown';
import EmojiTab from '@components/emoticonsDropdown/tabs/emoji';
import Icon, {getIconContent} from '@components/icon';
import {getOverlayRoot} from '@helpers/appWindow';
import {getManagersSession, isSessionLeaving} from '@lib/accounts/getCurrentAccount';
import {clickedCollectible, collectiblePickerItems, type CollectiblePickerItem} from '@helpers/collectibleStatusItems';

const openPickers = new WeakMap<HTMLElement, EmoticonsDropdown>();

export function openEmojiStatusPicker(options: {
  managers: AppManagers
  anchorElement: HTMLElement
  onChosen?: () => void
}) {
  const {managers, anchorElement} = options
  // * asked for by an account session that is over, or on its way out: it would open over the next account
  if(isSessionLeaving(getManagersSession(managers))) return;

  const openPicker = openPickers.get(anchorElement);
  if(openPicker) {
    openPicker.toggle(false);
    return;
  }

  // * the account's collectible gifts (unique Star Gifts) wear their model emoji as the status:
  // * they fill their own Collectibles section, one cell per gift, and a click wears that cell's
  // * own gift - several gifts can share a model document, so the payload travels with the cell
  const collectibleByDocId = new Map<string, EmojiStatus.emojiStatusCollectible>();
  const collectibles = managers.appUsersManager.getCollectibleEmojiStatuses().then(
    (emojiStatuses: AccountEmojiStatuses) => {
      const items = collectiblePickerItems(emojiStatuses);
      for(const item of items) {
        collectibleByDocId.set(String(item.docId), item.payload);
      }

      return items;
    },
    () => [] as CollectiblePickerItem[]
  );

  const emojiTab = new EmojiTab({
    noRegularEmoji: true,
    managers: managers,
    mainSets: () => {
      const defaultStatuses = managers.appStickersManager.getLocalStickerSet('inputStickerSetEmojiDefaultStatuses')
      .then((stickerSet) => {
        return stickerSet.documents.map((doc) => doc.id);
      });

      const convertEmojiStatuses = (emojiStatuses: AccountEmojiStatuses) => {
        return (emojiStatuses as AccountEmojiStatuses.accountEmojiStatuses)
        .statuses
        .map((status) => (status as EmojiStatus.emojiStatus).document_id)
        .filter(Boolean);
      };

      return [
        Promise.all([
          defaultStatuses,
          managers.appUsersManager.getRecentEmojiStatuses().then(convertEmojiStatuses),
          managers.appUsersManager.getDefaultEmojiStatuses().then(convertEmojiStatuses),
          managers.appEmojiManager.getRecentEmojis('custom')
        ]).then((arrays) => {
          return filterUnique(flatten(arrays));
        })
      ];
    },
    collectibles: () => collectibles,
    onClick: async(emoji) => {
      emoticonsDropdown.toggle(false);

      const collectible = clickedCollectible(emoji, collectibleByDocId);
      const noStatus = getIconContent('star') === emoji.emoji;
      let emojiStatus: EmojiStatus;
      if(collectible) {
        emojiStatus = {
          _: 'inputEmojiStatusCollectible',
          collectible_id: collectible.collectible_id
        };

        managers.appUsersManager.updateEmojiStatus(emojiStatus, collectible);
        options.onChosen?.();
        return;
      } else if(noStatus) {
        emojiStatus = {
          _: 'emojiStatusEmpty'
        };
      } else {
        emojiStatus = {
          _: 'emojiStatus',
          document_id: emoji.docId
        };

        options.onChosen?.()
      }

      managers.appUsersManager.updateEmojiStatus(emojiStatus);
    },
    canHaveEmojiTimer: true
  });

  const emoticonsDropdown = new EmoticonsDropdown({
    tabsToRender: [emojiTab],
    customParentElement: getOverlayRoot,
    suppressOutClick: true,
    getOpenPosition: () => {
      const rect = anchorElement.getBoundingClientRect();
      const cloned = cloneDOMRect(rect);
      cloned.left = rect.left + rect.width / 2;
      cloned.top = rect.top + rect.height / 2;
      return cloned;
    }
  });

  const textColor = 'primary-color';

  emoticonsDropdown.setTextColor(textColor);

  openPickers.set(anchorElement, emoticonsDropdown);

  emoticonsDropdown.addEventListener('closed', () => {
    openPickers.delete(anchorElement);
    emoticonsDropdown.hideAndDestroy();
  });

  emoticonsDropdown.onButtonClick();

  emojiTab.initPromise.then(() => {
    const emojiElement = Icon('star', 'super-emoji-premium-icon');
    emojiElement.style.color = `var(--${textColor})`;

    const category = emojiTab.getCustomCategory();

    emojiTab.addEmojiToCategory({
      category,
      element: emojiElement,
      batch: false,
      prepend: true
      // active: !iconEmojiId
    });

    // if(iconEmojiId) {
    //   emojiTab.setActive({docId: iconEmojiId, emoji: ''});
    // }
  });
}
