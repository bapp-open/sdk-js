import axios, {
  Axios,
  AxiosRequestConfig,
  CreateAxiosDefaults,
  Method,
} from "axios";

import type { Mapping } from "./types";

export type HostString = Mapping["Host"] | (string & {});
export type BappAutoApiOptions = {
  host?: HostString;
  hostAs?: HostString;
  axiosConfig?: CreateAxiosDefaults;
};

export type BappAutoApiRequestOptions = {
  filter?: Record<string, unknown>;
  axiosOptions?: AxiosRequestConfig;
};

export class BappAutoApi<
  THost extends HostString = "https://api.bapp.ro/auto-api/",
> {
  axiosInstance: Axios;

  constructor(options?: { host?: THost | HostString });
  constructor(options?: { host?: HostString; hostAs: THost | HostString });
  constructor(options: BappAutoApiOptions = {}) {
    const { host = "https://api.bapp.ro/auto-api/", axiosConfig } = options;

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
    options: Omit<BappAutoApiRequestOptions, "filter"> = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest(
      "GET",
      `/introspect/${contentType}/`,
      axiosOptions
    );
  }

  listEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    options: BappAutoApiRequestOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("GET", `/content-type/${contentType}/`, {
      ...axiosOptions,
      params: filter,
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
      params: filter,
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
      params: filter,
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
      params: filter,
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
      params: filter,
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
      params: filter,
    });
  }

  listTasks(options: Omit<BappAutoApiRequestOptions, "filter"> = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/tasks", axiosOptions);
  }

  detailTask(
    code: Mapping["types"][THost]["TaskCode"],
    options: Omit<BappAutoApiRequestOptions, "filter"> = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/tasks", {
      ...axiosOptions,
      params: { code },
    });
  }

  runTask(
    code: Mapping["types"][THost]["TaskCode"],
    payload: unknown,
    options: Omit<BappAutoApiRequestOptions, "filter"> = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("post", "/tasks", {
      ...axiosOptions,
      data: { code, payload },
    });
  }

  listWidgets(options: Omit<BappAutoApiRequestOptions, "filter"> = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/widgets", axiosOptions);
  }

  detailWidget(
    code: string,
    options: Omit<BappAutoApiRequestOptions, "filter"> = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/widgets", {
      ...axiosOptions,
      params: { code },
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
      params: filter,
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

const defaultBappAutoApi = new BappAutoApi();

export default defaultBappAutoApi;
