import {paintQrCode} from '@helpers/qrCode/paintQrCode';

describe('paintQrCode', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('waits for the current qr-code-styling canvas promise', async() => {
    vi.stubGlobal('fetch', vi.fn(async() => ({
      text: async() => '<svg style="fill:#000;"></svg>'
    })));

    let capturedOptions: any = null;
    class QRCodeStylingStub {
      public _canvasDrawingPromise = Promise.resolve();

      constructor(options: any) {
        capturedOptions = options;
      }

      public append(host: HTMLElement) {
        host.append(document.createElement('canvas'));
      }
    }

    const host = document.createElement('div');
    const result = await paintQrCode({
      data: 'test',
      size: 128,
      host,
      background: '#fff',
      foreground: '#000',
      logoColor: '#123456',
      QRCodeStylingCtor: QRCodeStylingStub
    });

    expect(result.canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(result.canvas.parentElement).toBe(host);

    // The centre logo must stay small enough for the code to remain scannable:
    // a full-size overlay (imageSize 1) made every QR unreadable.
    expect(capturedOptions.imageOptions.imageSize).toBeLessThanOrEqual(0.3);
    expect(capturedOptions.imageOptions.hideBackgroundDots).toBe(true);
    expect(capturedOptions.qrOptions.errorCorrectionLevel).toBe('H');
  });
});
