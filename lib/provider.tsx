import React, { useContext } from "react";

import { BAPP_AUTO_API_CONFIG_CONTEXT, HookRequestConfig } from "./context";
import { BappAutoApiUsageError } from "./errors";

export type BappAutoApiConfigProviderProps = Partial<HookRequestConfig> & {
  children?: React.ReactNode;
};

export const BappAutoApiConfigProvider = (
  props: BappAutoApiConfigProviderProps
) => {
  const { children, ...restProps } = props;

  const previousConfig = useContext(BAPP_AUTO_API_CONFIG_CONTEXT);
  const newConfig = {
    ...previousConfig,
    ...restProps,
  };

  if (!newConfig.bappAutoApi)
    throw new BappAutoApiUsageError(
      "BappAutoApiProvider received no bappAutoApi prop"
    );

  return (
    <BAPP_AUTO_API_CONFIG_CONTEXT.Provider value={newConfig}>
      {children}
    </BAPP_AUTO_API_CONFIG_CONTEXT.Provider>
  );
};
