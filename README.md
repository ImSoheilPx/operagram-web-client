![OperaGram](media/readme/operagram-banner.png)

# OperaGram Web

Browser client for the OperaGram server, available at https://operaweb.nightwolf.shop.

Download builds from [GitHub Releases](https://github.com/ImSoheilPx/operagram-web-client/releases).

App links use `oprag://`; official Telegram links continue to use `tg://`.

## Build and release

Run the **Build and release** workflow from the Actions tab with version `v0.1.0`. GitHub Actions compiles the application and publishes the release only after the build succeeds.

Use Node.js 24 and the pnpm version pinned in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm run build`. The build runs tests and type checking. Serve `dist/` and `public/assets/` over HTTPS. The default backend is `operagram.nightwolf.shop` over secure WebSocket.

## License

See `LICENSE` and the retained source copyright notices.
