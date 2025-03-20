// TODO: Add payloadQuerykey option, true to add entire payload or array of keys to add to queryKey
import {
  infiniteQueryOptions,
  QueryFunction,
  QueryKey,
  queryOptions,
} from "@tanstack/react-query";

import { getPageParam, mergeConfigs } from "./utils";
import { RequestOptions } from "./service";
import { HookRequestConfig } from "./context";
import { PagedData, RegisteredMapping } from "./types";

export type QueryRequestOptions = Omit<RequestOptions, "config"> & {
  config: HookRequestConfig<true>;
};

export const getQueryKey = (
  extraParts: unknown[],
  options: {
    options: QueryRequestOptions;
    useTenant?: boolean;
    useAppSlug?: boolean;
    useFilter?: boolean;
  }
) => {
  const {
    options: queryRequestOptions,
    useTenant = true,
    useAppSlug = true,
    useFilter = true,
  } = options;
  const { filter, config } = queryRequestOptions;
  const { appSlug = "account" } = config;
  let queryKey: unknown[] = ["_bappAutoApi"];

  if (useTenant && config.tenantId)
    queryKey = [
      ...queryKey,
      "t",
      config.tenantId?.toString()?.toLowerCase() ?? config.tenantId,
    ];
  if (useAppSlug) queryKey = [...queryKey, "a", appSlug.toLowerCase()];

  queryKey = [...queryKey, ...extraParts];

  if (
    useFilter &&
    filter != null &&
    Object.keys(filter).filter((key) => filter[key] !== undefined).length
  )
    queryKey = [...queryKey, filter];

  return queryKey;
};

export const getQueryFn = <
  TData = any,
  TFunc extends (...args: any[]) => Promise<TData> = any,
>(
  func: TFunc,
  ...args: Parameters<TFunc>
): QueryFunction<TData, QueryKey, unknown> => {
  const options = args.at(-1) as QueryRequestOptions;
  const { config } = options;
  const { bappAutoApi } = config;

  return ({ signal, pageParam }) => {
    const configOverrides: RequestOptions = {
      axiosConfig: { signal },
    };

    if (pageParam)
      configOverrides.filter = { ...configOverrides.filter, page: pageParam };

    return func.call(
      bappAutoApi,
      ...args.slice(0, -1),
      mergeConfigs(options, configOverrides)
    );
  };
};

// User
export const getMeQueryOptions = <TData = any>(
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["me"], {
      options,
      useTenant: false,
      useAppSlug: false,
    }),
    queryFn: getQueryFn(bappAutoApi.getMe, options),
  });
};

// Apps
export const getAppQueryOptions = <TData = any>(
  appSlug: string,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["a", appSlug.toLowerCase(), "app"], {
      options,
      useAppSlug: false,
    }),
    queryFn: getQueryFn(bappAutoApi.getApp, appSlug, options),
  });
};

// Entity
export const getEntityListIntrospectQueryOptions = <TData = any>(
  contentType: RegisteredMapping["ContentType"],
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(
      ["ct", contentType.toLowerCase(), "list-introspect"],
      {
        options,
      }
    ),
    queryFn: getQueryFn(
      bappAutoApi.getEntityListIntrospect,
      contentType,
      options
    ),
  });
};

export const getEntityDetailIntrospectQueryOptions = <TData = any>(
  contentType: RegisteredMapping["ContentType"],
  pk: string | undefined,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  const queryKeyExtra = ["ct", contentType.toLowerCase(), "detail-introspect"];
  if (pk) queryKeyExtra.push(pk);

  return queryOptions<TData>({
    queryKey: getQueryKey(queryKeyExtra, {
      options,
    }),
    queryFn: getQueryFn(
      bappAutoApi.getEntityDetailIntrospect,
      contentType,
      pk,
      options
    ),
  });
};

export const getEntityListQueryOptions = <TData = any>(
  contentType: RegisteredMapping["ContentType"],
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<PagedData<TData>>({
    queryKey: getQueryKey(["ct", contentType.toLowerCase(), "list"], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.listEntities, contentType, options),
  });
};

export const getEntityInfiniteListQueryOptions = <TData = any>(
  contentType: RegisteredMapping["ContentType"],
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return infiniteQueryOptions<PagedData<TData>>({
    queryKey: getQueryKey(["ct", contentType.toLowerCase(), "list"], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.listEntities, contentType, options),
    initialPageParam: 1,
    getPreviousPageParam: (firstPage) =>
      firstPage.previous ? getPageParam(firstPage.previous) : null,
    getNextPageParam: (lastPage) =>
      lastPage.next ? getPageParam(lastPage.next) : null,
  });
};

export const getEntityDetailQueryOptions = <TData = any>(
  contentType: RegisteredMapping["ContentType"],
  pk: string,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["ct", contentType.toLowerCase(), "detail", pk], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.getEntity, contentType, pk, options),
  });
};

// Tasks
export const getTaskListQueryOptions = <TData = any>(
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["task", "list"], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.listTasks, options),
  });
};

export const getTaskDetailQueryOptions = <TData = any>(
  code: RegisteredMapping["TaskCode"],
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["task", "detail", code.toLowerCase()], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.detailTask, code, options),
  });
};

export const getTaskRunQueryOptions = <TData = any>(
  code: RegisteredMapping["TaskCode"],
  payload: unknown = undefined,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  const extraParts: unknown[] = ["task", "run", code.toLowerCase()];
  if (payload != null && Object.keys(payload).length) extraParts.push(payload);

  return queryOptions<TData>({
    queryKey: getQueryKey(extraParts, {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.runTask, code, payload, options),
  });
};

// Widgets
export const getWidgetListQueryOptions = <TData = any>(
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["widget", "list"], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.listWidgets, options),
  });
};

export const getWidgetDetailQueryOptions = <TData = any>(
  code: string,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["widget", "detail", code.toLowerCase()], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.detailWidget, code, options),
  });
};

export const getWidgetRenderQueryOptions = <TData = any>(
  code: string,
  payload: unknown = undefined,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  const extraParts: unknown[] = ["widget", "render", code.toLowerCase()];
  if (payload != null && Object.keys(payload).length) extraParts.push(payload);

  return queryOptions<TData>({
    queryKey: getQueryKey(extraParts, {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.renderWidget, code, payload, options),
  });
};
