import getWebViewTgLink from '@helpers/getWebViewTgLink';

describe('getWebViewTgLink', () => {
  test('builds an OperaGram link from the path the frame sent', () => {
    expect(getWebViewTgLink('/durov')).toBe('https://operagram.nightwolf.shop/durov');
    expect(getWebViewTgLink('/durov/123?comment=1')).toBe('https://operagram.nightwolf.shop/durov/123?comment=1');
  });

  // `path_full` is frame-authored: concatenated onto the bare host, a leading dot walks out of the
  // registrable domain ('https://t.me' + '.evil.com/x')
  test('keeps frame-authored paths inside the public server host', () => {
    expect(new URL(getWebViewTgLink('.evil.com/x')).host).toBe('operagram.nightwolf.shop');
    expect(new URL(getWebViewTgLink('@evil.com/x')).host).toBe('operagram.nightwolf.shop');
    expect(new URL(getWebViewTgLink('//evil.com/x')).host).toBe('operagram.nightwolf.shop');
  });

  test('survives an empty path', () => {
    expect(getWebViewTgLink('')).toBe('https://operagram.nightwolf.shop/');
    expect(getWebViewTgLink(undefined)).toBe('https://operagram.nightwolf.shop/');
  });
});
