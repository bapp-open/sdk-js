import axios, { AxiosInstance, AxiosRequestConfig, Method } from "axios";

import { mergeConfigs } from "./utils";
import { Config, RegisteredMapping, PagedData } from "./types";

export type Options = {
  host?: string;
  axiosInstance?: AxiosInstance;
};

export type RequestOptions = {
  filter?: Record<string, unknown>;
  config?: Config;
  axiosConfig?: AxiosRequestConfig;
};

export class BappAutoApi {
  axiosInstance: AxiosInstance;

  constructor(options: Options = {}) {
    const { host = "https://panel.bapp.ro/api", axiosInstance } = options;

    this.axiosInstance = axiosInstance ?? axios.create({ baseURL: host });
  }

  async _makeRequest<TData = any>(
    method: Method,
    url: string,
    options: RequestOptions = {}
  ) {
    const { filter, config, axiosConfig } = options;
    const { appSlug = "account", tenantId } = config ?? {};

    const requestConfig = mergeConfigs(axiosConfig, {
      method,
      url,
      headers: {
        "x-app-slug": appSlug,
        "x-tenant-id": tenantId,
      },
      params: filter,
    });

    const res = await this.axiosInstance.request<TData>(requestConfig);
    return res.data;
  }

  // User
  getMe<TData = any>(options: RequestOptions = {}) {
    return this.runTask<TData>("bapp_framework.me", undefined, options);
  }

  // App
  getAppList<TData = any>(options: RequestOptions = {}) {
    return this.runTask<TData>("bapp_framework.getapp", undefined, options);
  }

  getApp<TData = any>(appSlug: string, options: RequestOptions = {}) {
    return this.runTask<TData>(
      "bapp_framework.getapp",
      undefined,
      mergeConfigs(options, { config: { appSlug } })
    );
  }

  // Entity
  getEntityListIntrospect<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    options: RequestOptions = {}
  ) {
    return this.runTask<TData>(
      "bapp_framework.listintrospect",
      undefined,
      mergeConfigs(options, { filter: { ct: contentType } })
    );
  }

  getEntityDetailIntrospect<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    pk: string,
    options: RequestOptions = {}
  ) {
    return this.runTask<TData>(
      "bapp_framework.detailintrospect",
      undefined,
      mergeConfigs(options, { filter: { ct: contentType, pk } })
    );
  }

  listEntities<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    options: RequestOptions = {}
  ) {
    return this._makeRequest<PagedData<TData>>(
      "GET",
      `/content-type/${contentType}/`,
      options
    );
  }

  getEntity<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    id: string,
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>(
      "GET",
      `/content-type/${contentType}/${id}/`,
      options
    );
  }

  createEntity<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    payload: unknown = undefined,
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>(
      "post",
      `/content-type/${contentType}/`,
      mergeConfigs(options, {
        axiosConfig: {
          data: payload,
        },
      })
    );
  }

  updateEntity<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    id: string,
    payload: unknown = undefined,
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>(
      "put",
      `/content-type/${contentType}/${id}/`,
      mergeConfigs(options, {
        data: payload,
      })
    );
  }

  updatePartialEntity<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    id: string,
    payload: unknown = undefined,
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>(
      "patch",
      `/content-type/${contentType}/${id}/`,
      mergeConfigs(options, {
        axiosConfig: {
          data: payload,
        },
      })
    );
  }

  deleteEntity<TData = any>(
    contentType: RegisteredMapping["ContentType"],
    id: string,
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>(
      "delete",
      `/content-type/${contentType}/${id}/`,
      options
    );
  }

  // Tasks
  listTasks<TData = any>(options: RequestOptions = {}) {
    return this._makeRequest<TData>("get", "/tasks", options);
  }

  detailTask<TData = any>(
    code: RegisteredMapping["TaskCode"],
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>("options", `/tasks/${code}`, options);
  }

  runTask<TData = any>(
    code: RegisteredMapping["TaskCode"],
    payload: unknown = undefined,
    options: RequestOptions = {}
  ) {
    const method = payload != null ? "GET" : "POST";
    return this._makeRequest<TData>(
      method,
      `/tasks/${code}`,
      mergeConfigs(options, {
        axiosConfig: {
          data: payload,
        },
      })
    );
  }

  // Widgets
  listWidgets<TData = any>(options: RequestOptions = {}) {
    return this._makeRequest<TData>("get", "/widgets", options);
  }

  detailWidget<TData = any>(code: string, options: RequestOptions = {}) {
    return this._makeRequest<TData>(
      "get",
      "/widgets",
      mergeConfigs(options, {
        filter: {
          code,
        },
      })
    );
  }

  renderWidget<TData = any>(
    code: string,
    payload: unknown = undefined,
    options: RequestOptions = {}
  ) {
    return this._makeRequest<TData>(
      "post",
      "/widgets",
      mergeConfigs(options, {
        axiosConfig: {
          data: {
            code,
            payload,
          },
        },
      })
    );
  }
}

export default BappAutoApi;
