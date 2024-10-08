import defaultBappAutoApi, {
  getEntityListQueryOptions,
  BappAutoApi,
  ExtractBappAutoApiHost,
} from "@bapp/auto-api-client";

// Default/Bapp instance
defaultBappAutoApi.listEntity("core.country", {
  filter: { someParam: "value" },
});
getEntityListQueryOptions("core.country");

defaultBappAutoApi.listEntity("inexistent.entity", {
  filter: { someParam: "value" },
});
getEntityListQueryOptions("inexistent.entity");

// Other host with hostAs
const hostAsBappAutoApi = new BappAutoApi({
  host: "localhost",
  hostAs: "https://app.product-alert-hub.com/api/",
});

hostAsBappAutoApi.listEntity("core.alert", { filter: { someParam: "value" } });
getEntityListQueryOptions("core.alert", { bappAutoApi: hostAsBappAutoApi });

hostAsBappAutoApi.listEntity("inexistent.entity", {
  filter: { someParam: "value" },
});
getEntityListQueryOptions("inexistent.entity", {
  bappAutoApi: hostAsBappAutoApi,
});

// Other random instance
const otherBappAutoApi = new BappAutoApi({
  host: "localhost",
});

otherBappAutoApi.listEntity("any.entity", {
  filter: { someParam: "value" },
});
getEntityListQueryOptions("any.entity", {
  bappAutoApi: otherBappAutoApi,
});

// Infer API host
type DefaultHost = ExtractBappAutoApiHost<typeof defaultBappAutoApi>;

type HostAs = ExtractBappAutoApiHost<typeof hostAsBappAutoApi>;
