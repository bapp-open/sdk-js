# bapp-auto-api-client-ts

Generic API to request data from and trigger actions in the Bapp API.

## Roadmap

- [x] Functions for the generic endpoints
- [ ] Tree shaking
- [ ] Generate Zod schemas for client-side validation
- [ ] Type inference based on content type

## Example usage

```ts
import bappApi from "@bapp/auto-api-client"

bappApi.listEntity("company_invoice.Orders", {
  filters: {
    paid: true,
  },
})
```

## Disclaimer

Proper documentation is WIP
