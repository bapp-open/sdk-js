import { createContext, useContext } from "react";

import { BappAutoApiUsageError } from "./errors";
import { Config } from "./types";
import BappAutoApi from "./service";

export type HookRequestConfig<TRequired extends boolean = false> = Config &
  (TRequired extends true
    ? {
        bappAutoApi: BappAutoApi;
      }
    : {
        bappAutoApi?: BappAutoApi;
      });

export const BAPP_AUTO_API_CONFIG_CONTEXT = createContext<
  Config & { bappAutoApi?: BappAutoApi }
>({
  appSlug: "account",
});

export const useBappAutoApiConfig = () => {
  const config = useContext(BAPP_AUTO_API_CONFIG_CONTEXT);

  if (!config.bappAutoApi)
    throw new BappAutoApiUsageError(
      "useBappAutoApiConfig used with no BappAutoApiProvider"
    );

  return config as HookRequestConfig<true>;
};
