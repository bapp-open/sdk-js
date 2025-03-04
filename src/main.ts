import BappAutoApi, { getEntityListQueryOptions } from "@bapp/auto-api-client";

import { Mapping } from "./auto-api-generated";

declare module "@bapp/auto-api-client" {
  interface Register {
    mapping: Mapping;
  }
}

// Bapp instance
const bappAutoApi = new BappAutoApi();

bappAutoApi.listEntities("core.country", {
  filter: { someParam: "value" },
});

getEntityListQueryOptions("core.country", {
  config: { bappAutoApi, appSlug: "account" },
});

bappAutoApi.listEntities("inexistent.entity", {
  filter: { someParam: "value" },
});

getEntityListQueryOptions("inexistent.entity", {
  config: { bappAutoApi, appSlug: "account" },
});
