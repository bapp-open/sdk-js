# Changelog

## 2.1.0

- New entry point `@bapp/auto-api-client/server`: `verifyEmbedToken` checks a signed
  embed token (a JWT with `typ` `bapp-embed+jwt`, signed with ES256) against the keys
  published at `{issuer}/.well-known/jwks.json`, with `JwksCache`, `ANY_TENANT`,
  `DEFAULT_ISSUER` and `EmbedVerifyError`; `signFlowWebhook` and `sendFlowWebhook`
  sign and send a flow webhook with an HMAC-SHA256 shared secret. It uses only
  WebCrypto and `fetch` and has no dependencies.
- New entry point `@bapp/auto-api-client/browser`: `readTokenFromLocation` and
  `requestClose` for a page that BAPP opens in an iframe. It does not verify the
  token; that is done on your server.
- The main entry `@bapp/auto-api-client` is unchanged.

Earlier versions are described in the git history.
