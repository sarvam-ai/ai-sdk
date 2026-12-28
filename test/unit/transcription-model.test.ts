import { strict as assert } from "node:assert";
import test from "node:test";
import { createSarvam } from "@/provider";

const bytes = new Uint8Array([0, 255, 128, 42]);

for (const audio of ["AP+AKg==", bytes]) {
	const format = typeof audio === "string" ? "base64" : "binary";
	test(`transcription uploads original bytes for ${format} audio`, async () => {
		const sarvam = createSarvam({
			apiKey: "test",
			fetch: async (_, init) => {
				assert(init?.body instanceof FormData);
				const file = init.body.get("file");
				assert(file instanceof Blob);
				assert.equal(file.type, "audio/wav");
				assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes);
				return Response.json({ transcript: "नमस्ते" });
			},
		});

		const result = await sarvam.transcription("saaras:v4").doGenerate({
			audio,
			mediaType: "audio/wav",
		});
		assert.equal(result.text, "नमस्ते");
	});
}
