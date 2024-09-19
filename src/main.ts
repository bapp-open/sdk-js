import BappApi from "@bapp/bapp-generic-api";

BappApi.list("test", { filter: { expand: 1 } });

BappApi.get("test", "123", { filter: { expand: 1 } });

BappApi.create("test", new FormData(), { filter: { expand: 1 } });

BappApi.update("test", "123", new FormData(), { filter: { expand: 1 } });

BappApi.updatePartial("test", "123", new FormData(), { filter: { expand: 1 } });

BappApi.delete("test", "123", { filter: { expand: 1 } });
