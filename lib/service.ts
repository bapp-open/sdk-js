import axios, {
  Axios,
  AxiosRequestConfig,
  CreateAxiosDefaults,
  Method,
} from "axios";

import type { Mapping } from "./types";

type HostString = Mapping["Host"] | string;

type BappApiOptions<THost extends HostString> = {
  host?: THost;
  axiosConfig?: CreateAxiosDefaults;
};

type BappApiMethodOptions = {
  filter?: Record<string, unknown>;
  axiosOptions?: AxiosRequestConfig;
};

export class BappApi<
  THost extends HostString = "https://api.bapp.ro/auto-api/",
> {
  _host: HostString;
  axiosInstance: Axios;

  constructor(options: BappApiOptions<THost> = {}) {
    const { host = "https://api.bapp.ro/auto-api/", axiosConfig } = options;

    this._host = host;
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

  listEntity(
    contentType: Mapping["types"][THost]["ContentType"],
    options: BappApiMethodOptions = {}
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
    options: BappApiMethodOptions = {}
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
    options: BappApiMethodOptions = {}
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
    options: BappApiMethodOptions = {}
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
    options: BappApiMethodOptions = {}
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
    options: BappApiMethodOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("delete", `/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: filter,
    });
  }

  listTasks(options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/tasks", axiosOptions);
  }

  detailTask(
    code: Mapping["types"][THost]["TaskCode"],
    options: BappApiMethodOptions = {}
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
    options: BappApiMethodOptions = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("post", "/tasks", {
      ...axiosOptions,
      data: { code, payload },
    });
  }

  listWidgets(options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/widgets", axiosOptions);
  }

  detailWidget(code: string, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/widgets", {
      ...axiosOptions,
      params: { code },
    });
  }

  renderWidget(
    code: string,
    payload: unknown,
    options: BappApiMethodOptions = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("post", "/widgets", {
      ...axiosOptions,
      data: { code, payload },
    });
  }

  listFlowActions(options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/actions", axiosOptions);
  }

  detailFlowAction(code: string, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/actions", {
      ...axiosOptions,
      params: { code },
    });
  }

  runFlowAction(
    code: string,
    payload: unknown,
    options: BappApiMethodOptions = {}
  ) {
    const { axiosOptions } = options;

    return this._makeRequest("post", "/actions", {
      ...axiosOptions,
      data: { code, payload },
    });
  }
}

const bappApi = new BappApi();

export default bappApi;
