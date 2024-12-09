import axios, {
  Axios,
  AxiosRequestConfig,
  CreateAxiosDefaults,
  Method,
} from "axios";

import type { Mapping } from "./types";

export type HostString = Mapping["Host"] | (string & {});
export type BappAutoApiOptions = {
  host: HostString;
  hostAs?: HostString;
  axiosConfig?: CreateAxiosDefaults;
};

export type BappAutoApiRequestOptions = {
  filter?: Record<string, unknown>;
  axiosOptions?: AxiosRequestConfig;
};

export class BappAutoApi<THost extends HostString = HostString> {
  axiosInstance: Axios;

  constructor(options: { host: THost | HostString });
  constructor(options: { host: HostString; hostAs: THost | HostString });
  constructor(options: BappAutoApiOptions) {
    const { host, axiosConfig } = options;

    this.axiosInstance = axios.create({
      ...axiosConfig,
      baseURL: host,
    });
  }

  async _makeRequest(
    method: Method,
    url: string,
    config: AxiosRequestConfig = {}
  ) {
    const res = await this.axiosInstance.request({
      ...config,
      method,
      url,
    });

    return res.data;
  }

  introspectEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("GET", `/introspect/${contentType}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  listEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("GET", `/content-type/${contentType}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  getEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    id: string,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("get", `/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  createEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    body: unknown,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("post", `/content-type/${contentType}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
      data: body,
    });
  }

  updateEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    id: string,
    body: unknown,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("put", `/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
      data: body,
    });
  }

  updatePartialEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    id: string,
    body: unknown,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("patch", `/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
      data: body,
    });
  }

  deleteEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    id: string,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("delete", `/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  listTasks(options: BappAutoApiRequestOptions = {}) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("get", "/tasks", {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  detailTask(
    code: Mapping["types"][THost]["TaskCode"],
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("options", `/tasks/${code}`, {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  runTask(
    code: Mapping["types"][THost]["TaskCode"],
    payload: unknown,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("post", `/tasks/${code}`, {
      ...axiosOptions,
      data: payload,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  listWidgets(options: BappAutoApiRequestOptions = {}) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("get", "/widgets", {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
    });
  }

  detailWidget(code: string, options: BappAutoApiRequestOptions = {}) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("get", "/widgets", {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter, code },
    });
  }

  renderWidget(
    code: string,
    payload: unknown,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("post", "/widgets", {
      ...axiosOptions,
      params: { ...axiosOptions?.params, ...filter },
      data: { code, payload },
    });
  }

  listFlowActions(options: BappAutoApiRequestOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/actions", axiosOptions);
  }

  detailFlowAction(code: string, options: BappAutoApiRequestOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/actions", {
      ...axiosOptions,
      params: { code },
    });
  }

  runFlowAction(
    code: string,
    payload: unknown,
    options: BappAutoApiRequestOptions = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("post", "/actions", {
      ...axiosOptions,
      data: { code, payload },
    });
  }
}

const defaultBappAutoApi = new BappAutoApi({
  host: "https://api.bapp.ro/auto-api/",
});

export default defaultBappAutoApi;
