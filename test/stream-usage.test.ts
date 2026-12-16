import assert from "node:assert/strict";
import { test } from "node:test";
import { streamText } from "ai";
import { SarvamChatLanguageModel } from "../src/chat/language-model";

const usage = { prompt_tokens: 16, completion_tokens: 12, total_tokens: 28 };
const zero = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };

for (const [name, fields, expected] of [
	["final usage", { usage }, [16, 12, 28]],
	["legacy usage", { x_sarvam: { usage } }, [16, 12, 28]],
	["prefer top-level zeros", { usage: zero, x_sarvam: { usage } }, [0, 0, 0]],
	["unknown usage", { usage: null }, [undefined, undefined, undefined]],
] as const) {
	test(name, async () => {
		const chunks = [
			{
				choices: [
					{ index: 0, delta: { content: "Hi" }, finish_reason: "stop" },
				],
				usage: null,
			},
			{ choices: [], ...fields },
		];
		const body = chunks
			.map((c) => "data: " + JSON.stringify(c) + "\n\n")
			.join("");
		const model = new SarvamChatLanguageModel(
			"sarvam-105b",
			{},
			{
				provider: "sarvam.chat",
				url: () => "https://example.invalid/chat/completions",
				headers: () => ({}),
				fetch: async () =>
					new Response(body + "data: [DONE]\n\n", {
						headers: { "Content-Type": "text/event-stream" },
					}),
			},
		);
		const result = streamText({ model, prompt: "Say Hi", maxRetries: 0 });
		const { inputTokens, outputTokens, totalTokens } = await result.usage;
		assert.deepEqual([inputTokens, outputTokens, totalTokens], expected);
		assert.equal(await result.text, "Hi");
	});
}
