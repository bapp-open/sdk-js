import axios, { Axios, AxiosRequestConfig } from "axios";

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

  listEntity(contentType: string, options: BappApiMethodOptions = {}) {
    const { filter, axiosOptions } = options;

    return this.axiosInstance.get(`/content-type/${contentType}/`, {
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

    return this.axiosInstance.get(`/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: filter,
    });
  }

  createEntity(
    contentType: string,
    body: FormData,
    options: BappApiMethodOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this.axiosInstance.post(`/content-type/${contentType}/`, body, {
      ...axiosOptions,
      params: filter,
    });
  }

  updateEntity(
    contentType: string,
    id: string,
    body: FormData,
    options: BappApiMethodOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this.axiosInstance.put(`/content-type/${contentType}/${id}/`, body, {
      ...axiosOptions,
      params: filter,
    });
  }

  updatePartialEntity(
    contentType: string,
    id: string,
    body: FormData,
    options: BappApiMethodOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this.axiosInstance.patch(
      `/content-type/${contentType}/${id}/`,
      body,
      {
        ...axiosOptions,
        params: filter,
      }
    );
  }

  deleteEntity(
    contentType: string,
    id: string,
    options: BappApiMethodOptions = {}
  ) {
    const { filter, axiosOptions } = options;

    return this.axiosInstance.delete(`/content-type/${contentType}/${id}/`, {
      ...axiosOptions,
      params: filter,
    });
  }

  listTasks(options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.get("/tasks", axiosOptions);
  }

  detailTask(code: string, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.get("/tasks", {
      ...axiosOptions,
      params: { code },
    });
  }

  runTask(code: string, payload: unknown, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.post("/tasks", { code, payload }, axiosOptions);
  }

  listWidgets(options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.get("/widgets", axiosOptions);
  }

  detailWidget(code: string, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.get("/widgets", {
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

    return this.axiosInstance.post("/widgets", { code, payload }, axiosOptions);
  }

  listFlowActions(options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.get("/actions", axiosOptions);
  }

  detailFlowAction(code: string, options: BappApiMethodOptions = {}) {
    const { axiosOptions } = options;

    return this.axiosInstance.get("/actions", {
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

    return this.axiosInstance.post("/actions", { code, payload }, axiosOptions);
  }
}

const bappApi = new BappApi();

export default bappApi;
