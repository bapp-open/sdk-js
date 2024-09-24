import bappAutoApi, {
  BappAutoApi,
  getEntityListQueryOptions,
} from "@bapp/auto-api-client";

// Default/Bapp instance
bappAutoApi.listEntity("core.country", { filter: { someParam: "value" } });
getEntityListQueryOptions("core.country");

const otherBappAutoApi = new BappAutoApi({
  host: "localhost",
});

// Other random instance
otherBappAutoApi.listEntity("any_module.anyentity", {
  filter: { someParam: "value" },
});
getEntityListQueryOptions("any_module.anyentity", {
  bappAutoApi: otherBappAutoApi,
});
