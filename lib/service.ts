import axios, { Axios, AxiosRequestConfig, Method } from "axios";

type BappApiOptions = {
  axiosInstance?: Axios;
};

type BappApiMethodOptions = {
  filter?: Record<string, unknown>;
  axiosOptions?: AxiosRequestConfig;
};

export class BappApi {
  axiosInstance: Axios;

  constructor(options: BappApiOptions = {}) {
    const { axiosInstance } = options;

    this.axiosInstance =
      axiosInstance ??
      axios.create({
        baseURL: "https://api.bapp.ro/auto-api",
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

  listEntity(contentType: string, options: BappApiMethodOptions = {}) {
    const { filter, axiosOptions } = options;

    return this._makeRequest("GET", `/content-type/${contentType}/`, {
      ...axiosOptions,
      params: filter,
    });
  }

  getEntity(
    contentType: string,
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
    contentType: string,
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
    contentType: string,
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
    contentType: string,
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
    contentType: string,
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

  detailTask(code: string, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this._makeRequest("get", "/tasks", {
      ...axiosOptions,
      params: { code },
    });
  }

  runTask(code: string, payload: unknown, options: BappApiMethodOptions = {}) {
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
