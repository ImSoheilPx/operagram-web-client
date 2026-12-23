import {describe, expect, it} from 'vitest';
import App, {getAppVersionText, getAppVersionWithRelease} from '@config/app';

describe('getAppVersionText', () => {
  it('writes the OwpenGram release after the upstream version, as the desktop does', () => {
    expect(getAppVersionText('O11')).toBe(`OperaGram Web ${App.version}_O11`);
    expect(getAppVersionText('O11.1')).toBe(`OperaGram Web ${App.version}_O11.1`);
  });

  it('shows the upstream version alone in a build without a release', () => {
    expect(getAppVersionText('')).toBe(`OperaGram Web ${App.version}`);
    expect(getAppVersionWithRelease('')).toBe(App.version);
  });
});
