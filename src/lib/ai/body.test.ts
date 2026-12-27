import { describe, expect, it } from "vitest";

import { capsFor, capsFromList, chatBody, geminiConfig } from "./body";
import { shape, STRING } from "./contract";

const req = { system: "s", user: "u", temperature: 0.3, maxOutputTokens: 500 };
const schema = shape({ answer: STRING });

describe("request body by model", () => {
  it("without a schema the platform's requests are what they always were", () => {
    const messages = [{ role: "system", content: "s" }, { role: "user", content: "u" }];
    for (const [p, m] of [["deepseek", "deepseek-chat"], ["groq", "openai/gpt-oss-120b"]]) {
      expect(chatBody(req, m, capsFor(p, m))).toEqual({ model: m, messages, response_format: { type: "json_object" }, temperature: 0.3, max_tokens: 500 });
    }
    expect(geminiConfig(req)).toEqual({ responseMimeType: "application/json", temperature: 0.3, maxOutputTokens: 500 });
    expect(geminiConfig({ system: "", user: "" }, 8192)).toMatchObject({ temperature: 0, maxOutputTokens: 8192 });
  });

  it("a schema goes only to models that hold to one", () => {
    expect(chatBody({ ...req, schema }, "m", capsFor("groq", "openai/gpt-oss-120b")).response_format).toMatchObject({ type: "json_schema", json_schema: { strict: true, schema } });
    expect(chatBody({ ...req, schema }, "m", capsFor("deepseek", "deepseek-chat")).response_format).toEqual({ type: "json_object" });
    expect(geminiConfig({ ...req, schema })).toMatchObject({ responseJsonSchema: schema });
  });

  it("leaves out what a model doesn't list", () => {
    const b = chatBody({ ...req, schema }, "m", capsFromList(["structured_outputs", "max_completion_tokens"]));
    expect(b).toMatchObject({ response_format: { type: "json_schema" }, max_completion_tokens: 500, provider: { require_parameters: true } });
    expect(b).not.toHaveProperty("temperature");
    expect(b).not.toHaveProperty("max_tokens");
    expect(chatBody(req, "m", capsFromList([]))).not.toHaveProperty("response_format");
  });
});
