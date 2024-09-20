import fs from "fs";
import path from "path";
import axios from "axios";
import { compile } from "json-schema-to-typescript";

const HOSTS = ["https://api.bapp.ro/auto-api/"];

const requestHostSchema = async (host) => {
  const res = await axios.post(
    "/tasks",
    {
      code: "bapp_framework.UIContentTypes",
    },
    {
      baseURL: host,
    }
  );

  return res.data;
};

const generateHostSchema = async (host) => {
  const hostSchema = await requestHostSchema(host);

  return [
    host,
    {
      properties: {
        contentType: {
          type: "string",
          enum: Object.keys(hostSchema.content_types),
        },

        taskCode: {
          type: "string",
          enum: Object.keys(hostSchema.tasks),
        },
      },
      required: ["contentType", "taskCode"],
    },
  ];
};

const init = async () => {
  const hostSchemas = await Promise.all(
    HOSTS.map((host) => generateHostSchema(host))
  );

  const fullSchema = hostSchemas.reduce(
    (fullSchema, [host, hostSchema]) => ({
      ...fullSchema,
      properties: {
        ...fullSchema.properties,
        [host]: hostSchema,
      },
      required: [...fullSchema.required, host],
    }),
    {
      properties: {},
      required: [],
    }
  );

  const types = await compile(fullSchema, "Mapping", {
    additionalProperties: false,
  });

  const typesFilePath = path.join(import.meta.dirname, "..", "lib", "types.ts");
  await fs.promises.writeFile(typesFilePath, types);
};

init();
