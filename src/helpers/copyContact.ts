import {OPERAGRAM_PUBLIC_LINK_PREFIX} from '@config/operagram';
import {toastNew} from '@components/toast';
import {copyTextToClipboard} from '@helpers/clipboard';

/*
 * Copying the ways to reach a peer — its username, its public link, a phone number — each with the
 * toast that says what went to the clipboard.
 */

export const T_ME = OPERAGRAM_PUBLIC_LINK_PREFIX;

/** As `@username`. */
export function copyUsername(username: string) {
  copyTextToClipboard('@' + username);
  toastNew({langPackKey: 'UsernameCopied'});
}

/** The public base and the path — a username, or a `+phone`. */
export function copyTmeLink(path: string) {
  copyTextToClipboard(T_ME + path);
  toastNew({langPackKey: 'LinkCopied'});
}

/** Without the spaces it is shown with, so it pastes as one number. */
export function copyPhoneNumber(phone: string) {
  copyTextToClipboard(phone.replace(/\s/g, ''));
  toastNew({langPackKey: 'PhoneCopied'});
}

export function copyPeerId(id: string) {
  copyTextToClipboard(id);
  toastNew({langPackKey: 'IdCopied'});
}
