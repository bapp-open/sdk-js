import fs from "fs";
import path from "path";
import axios from "axios";
import { compile } from "json-schema-to-typescript";

const HOSTS = [
  "https://api.bapp.ro/auto-api/",
  "https://app.product-alert-hub.com/api/",
];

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
        ContentType: {
          type: "string",
          enum: Object.keys(hostSchema.content_types),
        },

        TaskCode: {
          type: "string",
          enum: Object.keys(hostSchema.tasks),
        },
      },
      required: ["ContentType", "TaskCode"],
    },
  ];
};

const init = async () => {
  const hostSchemas = await Promise.all(
    HOSTS.map((host) => generateHostSchema(host))
  );

  const fullSchema = hostSchemas.reduce(
    (fullSchema, [host, hostSchema]) => {
      fullSchema.properties.types.properties = {
        ...fullSchema.properties.types.properties,
        [host]: hostSchema,
      };
      fullSchema.properties.types.required = [
        ...fullSchema.properties.types.required,
        host,
      ];

      return fullSchema;
    },
    {
      properties: {
        Host: {
          type: "string",
          enum: HOSTS,
        },

        types: {
          properties: {},
          additionalProperties: {
            properties: {
              ContentType: {
                type: "string",
              },

              TaskCode: {
                type: "string",
              },
            },
            required: ["ContentType", "TaskCode"],
          },
          required: [],
        },
      },
      required: ["Host", "types"],
    }
  );

  const types = await compile(fullSchema, "Mapping", {
    additionalProperties: false,
  });

  const typesFilePath = path.join(
    import.meta.dirname,
    "..",
    "lib",
    "generated-types.ts"
  );
  await fs.promises.writeFile(typesFilePath, types);
};

init();
