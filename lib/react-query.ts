import {
  infiniteQueryOptions,
  QueryFunction,
  QueryKey,
  queryOptions,
} from "@tanstack/react-query";

import { getPageParam, mergeConfigs } from "./utils";
import { RequestOptions } from "./service";
import { useBappAutoApiConfig, HookRequestConfig } from "./context";
import { PagedData, RegisteredMapping } from "./types";

export const useQueryOptions = <
  TData = any,
  TGetter extends (
    ...args: unknown[]
  ) => ReturnType<typeof queryOptions<TData>> = any,
>(
  getter: TGetter,
  ...args: Parameters<TGetter>
) => {
  const config = useBappAutoApiConfig();
  const options = args.at(getter.length - 1);

  const unusedArgsCount = Math.max(getter.length - args.length - 1, 0);
  return getter(
    args.slice(0, getter.length - 1),
    ...new Array(unusedArgsCount).fill(undefined),
    mergeConfigs(options, { config })
  );
};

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
  let queryKey: unknown[] = ["_bappAutoApi"];

  if (useTenant && config.tenantId)
    queryKey = [...queryKey, "t", config.tenantId];
  if (useAppSlug) queryKey = [...queryKey, "a", config.appSlug];

  queryKey = [...queryKey, ...extraParts];

  if (useFilter && filter != null && Object.keys(filter).length)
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
  const options = args.at(func.length - 1) as RequestOptions;

  const unusedArgsCount = Math.max(func.length - args.length - 1, 0);
  return ({ signal, pageParam }) => {
    const configOverrides: RequestOptions = {
      axiosConfig: { signal },
    };

    if (pageParam)
      configOverrides.filter = { ...configOverrides.filter, page: pageParam };

    return func(
      ...args.slice(0, func.length - 1),
      ...new Array(unusedArgsCount).fill(undefined),
      mergeConfigs(options, {
        filter: {
          page: pageParam,
        },
        axiosConfig: { signal },
      })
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
export const getAppListQueryOptions = <TData = any>(
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["app", "list"], {
      options,
      useTenant: false,
      useAppSlug: false,
    }),
    queryFn: getQueryFn(bappAutoApi.getAppList, options),
  });
};

export const getAppQueryOptions = <TData = any>(
  appSlug: string,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["app", appSlug], {
      options,
      useTenant: false,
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
    queryKey: getQueryKey(["ct", contentType, "list-introspect"], {
      options,
    }),
    queryFn: getQueryFn(
      bappAutoApi.getEntityListIntrospect,
      contentType,
      options
    ),
  });
};

export const getEntityDetailIntrospectQueryOptions = <TData = any>(
  contentType: RegisteredMapping["ContentType"],
  pk: string,
  options: QueryRequestOptions
) => {
  const {
    config: { bappAutoApi },
  } = options;

  return queryOptions<TData>({
    queryKey: getQueryKey(["ct", contentType, "detail-introspect", pk], {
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
    queryKey: getQueryKey(["ct", contentType, "list"], {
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
    queryKey: getQueryKey(["ct", contentType, "list"], {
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
    queryKey: getQueryKey(["ct", contentType, "detail", pk], {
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
    queryKey: getQueryKey(["task", "detail", code], {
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

  return queryOptions<TData>({
    queryKey: getQueryKey(["task", "run", code], {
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
    queryKey: getQueryKey(["widget", "detail"], {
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

  return queryOptions<TData>({
    queryKey: getQueryKey(["widget", "render", code], {
      options,
    }),
    queryFn: getQueryFn(bappAutoApi.renderWidget, code, payload, options),
  });
};
