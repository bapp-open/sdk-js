import type { BappAutoApi } from "./service";

export type * from "./generated-types";

export type ExtractBappAutoApiHost<TBappAutoApi> =
  TBappAutoApi extends BappAutoApi<infer THost> ? THost : never;
