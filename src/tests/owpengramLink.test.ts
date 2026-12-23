/*
 * Links to the objects of an OwpenGram server: built as `oprag://<link host>/<path>` (the host of the
 * server's me_url_prefix), read back as the t.me links they stand for - and an oprag:// link of
 * another server is never taken for one of this server's.
 */

import {afterEach, describe, expect, test, vi} from 'vitest';
import {
  applyServerConfigLinkHost,
  getLinkHostFromMeUrlPrefix,
  getOwpengramLinkHost,
  getServerLink,
  getServerLinkLabel,
  getServerLinkPrefix,
  isServerLinkUrl,
  setOwpengramLinkHost
} from '@helpers/owpengramLink';
import matchTelegramUrlHost from '@lib/richTextProcessor/matchTelegramUrlHost';
import wrapUrl from '@lib/richTextProcessor/wrapUrl';
import parseEntities from '@lib/richTextProcessor/parseEntities';
import addAnchorListener from '@helpers/addAnchorListener';

const HOST = 'me.owpengram.org';

afterEach(() => {
  setOwpengramLinkHost('');
  vi.unstubAllGlobals();
});

describe('the link host of a me_url_prefix', () => {
  test.each([
    ['https://me.owpengram.org/', 'me.owpengram.org'],
    ['https://Me.OwpenGram.org', 'me.owpengram.org'],
    ['http://192.168.0.10/', '192.168.0.10'],
    ['http://192.168.0.10:8080/', '192.168.0.10:8080'],
    ['o.me/', 'o.me'],
    ['https://me.owpengram.org/sub/', 'me.owpengram.org']
  ])('reads %s as %s', (prefix, host) => {
    expect(getLinkHostFromMeUrlPrefix(prefix)).toBe(host);
  });

  test.each([
    'https://t.me/',
    'https://telegram.me/',
    'https://telegram.dog/',
    'https://T.ME',
    '',
    undefined
  ])('has none for Telegram\'s own or no prefix (%s)', (prefix) => {
    expect(getLinkHostFromMeUrlPrefix(prefix)).toBe('');
  });

  test('takes it from help.getConfig and keeps it for the next start', () => {
    applyServerConfigLinkHost({me_url_prefix: 'https://me.owpengram.org/'});
    expect(getOwpengramLinkHost()).toBe(HOST);
    expect(localStorage.getItem('owpg_link_host')).toBe(HOST);

    // a config without the field changes nothing
    applyServerConfigLinkHost({});
    expect(getOwpengramLinkHost()).toBe(HOST);

    // a server back on t.me forgets it
    applyServerConfigLinkHost({me_url_prefix: 'https://t.me/'});
    expect(getOwpengramLinkHost()).toBe('');
    expect(localStorage.getItem('owpg_link_host')).toBeNull();
  });

  test('is known at once on the next start', async() => {
    localStorage.setItem('owpg_link_host', HOST);
    vi.resetModules();
    const fresh = await import('@helpers/owpengramLink');
    expect(fresh.getServerLink('durov')).toBe('oprag://me.owpengram.org/durov');
    fresh.setOwpengramLinkHost('');
  });
});

describe('the link the client builds', () => {
  test.each([
    ['durov', 'https://operagram.nightwolf.shop/durov', 'operagram.nightwolf.shop/durov'],
    ['+AbCdEf', 'https://operagram.nightwolf.shop/+AbCdEf', 'operagram.nightwolf.shop/+AbCdEf'],
    ['addstickers/Animals', 'https://operagram.nightwolf.shop/addstickers/Animals', 'operagram.nightwolf.shop/addstickers/Animals'],
    ['c/123/45', 'https://operagram.nightwolf.shop/c/123/45', 'operagram.nightwolf.shop/c/123/45']
  ])('uses the configured public host before negotiation (%s)', (path, link, label) => {
    expect(getServerLink(path)).toBe(link);
    expect(getServerLinkLabel(path)).toBe(label);
    expect(getServerLinkPrefix()).toBe('https://operagram.nightwolf.shop/');
    expect(getServerLinkPrefix(false)).toBe('operagram.nightwolf.shop/');
  });

  test.each([
    ['durov', 'oprag://me.owpengram.org/durov'],
    ['+AbCdEf', 'oprag://me.owpengram.org/+AbCdEf'],
    ['addstickers/Animals', 'oprag://me.owpengram.org/addstickers/Animals'],
    ['addemoji/Set', 'oprag://me.owpengram.org/addemoji/Set'],
    ['c/123/45', 'oprag://me.owpengram.org/c/123/45'],
    ['durov/s/7', 'oprag://me.owpengram.org/durov/s/7'],
    ['/durov', 'oprag://me.owpengram.org/durov']
  ])('is oprag:// on an OwpenGram server (%s)', (path, link) => {
    setOwpengramLinkHost(HOST);
    expect(getServerLink(path)).toBe(link);
    // an owpg link is shown whole: without its scheme it would read as a web page's
    expect(getServerLinkLabel(path)).toBe(link);
    expect(getServerLinkPrefix(false)).toBe('oprag://me.owpengram.org/');
  });
});

describe('a link of this server', () => {
  test.each([
    'oprag://me.owpengram.org/durov',
    'oprag://ME.owpengram.org/durov',
    'https://me.owpengram.org/+AbCdEf',
    'http://me.owpengram.org/durov',
    'https://me.owpengram.org:443/durov'
  ])('is %s', (url) => {
    setOwpengramLinkHost(HOST);
    expect(isServerLinkUrl(new URL(url))).toBe(true);
    expect(matchTelegramUrlHost(new URL(url))).toEqual({prefix: undefined});
  });

  test.each([
    'oprag://other.server.org/durov',
    'oprag://durov.me.owpengram.org/',
    'https://me.owpengram.org.evil.com/durov',
    'https://user@me.owpengram.org/durov',
    'oprag://user:pw@me.owpengram.org/durov',
    'ftp://me.owpengram.org/durov',
    'tg://resolve?domain=durov'
  ])('is not %s', (url) => {
    setOwpengramLinkHost(HOST);
    expect(isServerLinkUrl(new URL(url))).toBe(false);
    expect(matchTelegramUrlHost(new URL(url))).toBeUndefined();
  });

  test('is none before the server has named its host', () => {
    expect(isServerLinkUrl(new URL('oprag://me.owpengram.org/durov'))).toBe(false);
  });

  test('takes its port into account only when the server names one', () => {
    setOwpengramLinkHost('192.168.0.10:8080');
    expect(isServerLinkUrl(new URL('oprag://192.168.0.10:8080/durov'))).toBe(true);
    expect(isServerLinkUrl(new URL('oprag://192.168.0.10/durov'))).toBe(false);
  });
});

describe('wrapUrl with oprag:// links', () => {
  function stubHandlers() {
    ['im', 'joinchat', 'addstickers', 'addemoji', 'owpgLink'].forEach((name) => vi.stubGlobal(name, vi.fn()));
  }

  test.each([
    ['oprag://me.owpengram.org/durov', 'im'],
    ['oprag://me.owpengram.org/durov/123', 'im'],
    ['oprag://me.owpengram.org/c/123/45', 'im'],
    ['oprag://me.owpengram.org/durov/s/7', 'im'],
    ['oprag://me.owpengram.org/+AbCdEf', 'joinchat'],
    ['oprag://me.owpengram.org/joinchat/AbCdEf', 'joinchat'],
    ['oprag://me.owpengram.org/addstickers/Animals', 'addstickers'],
    ['oprag://me.owpengram.org/addemoji/Set', 'addemoji'],
    // the server's own pretty links (its invite links come so) are read the same way
    ['https://me.owpengram.org/+AbCdEf', 'joinchat'],
    ['me.owpengram.org/durov', 'im']
  ])('reads %s as the t.me link it stands for', (url, onclick) => {
    setOwpengramLinkHost(HOST);
    stubHandlers();
    const wrapped = wrapUrl(url);
    expect(wrapped.onclick).toBe(onclick);
    // the anchor keeps the link as it was written
    expect(wrapped.url).toBe(url.includes('://') ? url : 'https://' + url);
  });

  test.each([
    'oprag://other.server.org/durov',
    'oprag://other.server.org/+AbCdEf',
    // drawn before help.getConfig answered: the handler looks again at the click
    'oprag://me.owpengram.org/durov'
  ])('hands %s of a server it does not know to the owpg handler', (url) => {
    stubHandlers();
    expect(wrapUrl(url).onclick).toBe('owpgLink');
  });

  test('hands a path of this server no handler reads to the owpg handler, never to the browser', () => {
    setOwpengramLinkHost(HOST);
    stubHandlers();
    expect(wrapUrl('oprag://me.owpengram.org/a/b/c/d').onclick).toBe('owpgLink');
  });

  test('leaves the server\'s pretty link of another host to the browser', () => {
    setOwpengramLinkHost(HOST);
    stubHandlers();
    expect(wrapUrl('https://other.server.org/durov').onclick).toBeUndefined();
  });

  test('gives the handler the path of the oprag:// link', () => {
    setOwpengramLinkHost(HOST);
    let received: {pathnameParams: string[], uriParams: any};
    addAnchorListener({name: 'im', callback: ({pathnameParams, uriParams}) => received = {pathnameParams, uriParams}});

    const anchor = document.createElement('a');
    anchor.href = 'oprag://me.owpengram.org/durov/123?comment=5';
    (window as any).im(anchor);

    expect(received.pathnameParams).toEqual(['durov', '123']);
    expect(received.uriParams).toEqual({comment: '5'});
  });
});

describe('an oprag:// link in a text', () => {
  test.each([
    ['look at oprag://me.owpengram.org/durov now', 8, 'oprag://me.owpengram.org/durov'],
    ['oprag://192.168.0.10/+AbCdEf', 0, 'oprag://192.168.0.10/+AbCdEf'],
    ['oprag://o.me/addstickers/Animals.', 0, 'oprag://o.me/addstickers/Animals']
  ])('is a link: %s', (text, offset, link) => {
    const entities = parseEntities(text).filter((entity) => entity._ === 'messageEntityUrl');
    expect(entities).toEqual([{_: 'messageEntityUrl', offset, length: link.length}]);
  });
});
