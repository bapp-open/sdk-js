import {
  queryOptions,
  infiniteQueryOptions,
  QueryKey,
  InfiniteData,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";

import DEFAULT_BAPP_AUTO_API from "./service";
import type {
  BappAutoApi,
  HostString,
  BappAutoApiRequestOptions,
} from "./service";
import type { Mapping } from "./types";

export type GetPageParamFunction = (url: string) => number | null | undefined;

export type BappAutoApiQueryOptions<THost extends HostString> =
  BappAutoApiRequestOptions & {
    bappAutoApi?: BappAutoApi<THost>;
  };

export type BappAutoApiInfiniteQueryOptions<THost extends HostString> =
  BappAutoApiQueryOptions<THost> & {
    getPageParam?: GetPageParamFunction;
  };

export type PagedData<TData = unknown> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: TData[];
};

const DEFAULT_GET_PAGE_PARAM = (url: string) => {
  const pageQueryParam = new URL(url).searchParams.get("page");
  if (!pageQueryParam) return;

  const parsedPage = parseInt(pageQueryParam);
  if (Number.isNaN(parsedPage)) return;

  return parsedPage;
};

export const getIntrospectEntityQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  contentType: Mapping["types"][THost]["ContentType"],
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", contentType, "introspect"],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).introspectEntity(contentType, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getEntityListQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  contentType: Mapping["types"][THost]["ContentType"],
  options: BappAutoApiQueryOptions<THost> = {}
) => {
  const { filter, bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", contentType, "list", filter],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).listEntity(contentType, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getEntityInfiniteQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  contentType: Mapping["types"][THost]["ContentType"],
  options: BappAutoApiInfiniteQueryOptions<THost> = {}
) => {
  const {
    filter,
    bappAutoApi = DEFAULT_BAPP_AUTO_API,
    getPageParam = DEFAULT_GET_PAGE_PARAM,
    ...restOptions
  } = options;

  return infiniteQueryOptions<
    PagedData,
    AxiosError,
    InfiniteData<PagedData, number>,
    QueryKey,
    number
  >({
    queryKey: ["_bappAutoApi", contentType, "list", filter],
    queryFn: ({ pageParam, signal }) =>
      (bappAutoApi as BappAutoApi<THost>).listEntity(contentType, {
        ...restOptions,
        filter: {
          ...filter,
          page: pageParam,
        },
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
    initialPageParam: 1,
    getPreviousPageParam: (firstPage) =>
      firstPage.previous ? getPageParam(firstPage.previous) : null,
    getNextPageParam: (lastPage) =>
      lastPage.next ? getPageParam(lastPage.next) : null,
  });
};

export const getEntityDetailQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  contentType: Mapping["types"][THost]["ContentType"],
  id: string,
  options: BappAutoApiQueryOptions<THost> = {}
) => {
  const { filter, bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", contentType, "detail", id, filter],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).getEntity(contentType, id, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getTaskListQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "tasks", "list"],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).listTasks({
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getTaskDetailQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  code: Mapping["types"][THost]["TaskCode"],
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "tasks", "detail", code],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).detailTask(code, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getTaskRunQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  code: Mapping["types"][THost]["TaskCode"],
  payload: unknown,
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "tasks", "run", code],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).runTask(code, payload, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getWidgetListQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "widgets", "list"],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).listWidgets({
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getWidgetDetailQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  code: string,
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "widgets", "detail", code],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).detailWidget(code, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getWidgetRenderQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  code: string,
  payload: unknown,
  options: BappAutoApiQueryOptions<THost> = {}
) => {
  const { filter, bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "widgets", "render", code, payload, filter],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).renderWidget(code, payload, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getFlowActionListQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "flows", "list"],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).listFlowActions({
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};

export const getFlowActionDetailQueryOptions = <
  THost extends HostString = "https://api.bapp.ro/auto-api/",
>(
  code: string,
  options: Omit<BappAutoApiQueryOptions<THost>, "filter"> = {}
) => {
  const { bappAutoApi = DEFAULT_BAPP_AUTO_API } = options;

  return queryOptions({
    queryKey: ["_bappAutoApi", "flows", "detail", code],
    queryFn: ({ signal }) =>
      (bappAutoApi as BappAutoApi<THost>).detailFlowAction(code, {
        ...options,
        axiosOptions: {
          ...options.axiosOptions,
          signal,
        },
      }),
  });
};
