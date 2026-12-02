/**
 * Warm up shared OCR + Vietnamese translations for WDU203c.
 *
 * Required environment variable:
 *   WDU_APP_ACCESS_KEY The same APP_ACCESS_KEY configured in the Worker
 *
 * Optional:
 *   WDU_WORKER_URL     Overrides the default Cloudflare Worker URL
 *
 * Optional:
 *   WDU_START=1
 *   WDU_END=10         Default range is questions 1-10
 *
 * Run with Node.js 20+:
 *   node tools/pretranslate-wdu203c.mjs
 */

import { writeFile } from "node:fs/promises";

const WORKER_URL = process.env.WDU_WORKER_URL || "https://wdu203c-ai-translator.vylcce200285.workers.dev";
const ACCESS_KEY = process.env.WDU_APP_ACCESS_KEY;
const START = Number(process.env.WDU_START || 1);
const END = Number(process.env.WDU_END || 10);
const IMAGE_BASE =
    "https://raw.githubusercontent.com/vylcce200285-ai/Cvy_cousera/main/img-wdu/";

if (!WORKER_URL || !ACCESS_KEY) {
    console.error("Missing WDU_WORKER_URL or WDU_APP_ACCESS_KEY.");
    process.exit(1);
}

if (!Number.isInteger(START) || !Number.isInteger(END) ||
    START < 1 || END > 343 || START > END) {
    console.error("Invalid range. WDU_START and WDU_END must be within 1-343.");
    process.exit(1);
}

const results = [];

for (let questionNumber = START; questionNumber <= END; questionNumber++) {
    const imageUrl = `${IMAGE_BASE}wdu%20(${questionNumber}).png`;

    try {
        console.log(`[${questionNumber}/${END}] Downloading question image...`);

        const imageResponse = await fetch(imageUrl, {
            signal: AbortSignal.timeout(30000)
        });

        if (!imageResponse.ok) {
            throw new Error(`Image download failed (HTTP ${imageResponse.status}).`);
        }

        const downloadedType = imageResponse.headers.get("content-type")?.split(";")[0] || "";
        const mimeType = ["image/png", "image/jpeg", "image/webp"].includes(downloadedType)
            ? downloadedType
            : "image/png";
        const imageBytes = Buffer.from(await imageResponse.arrayBuffer());
        const imageBase64 = imageBytes.toString("base64");

        const response = await fetch(WORKER_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-App-Access": ACCESS_KEY
            },
            body: JSON.stringify({ questionNumber, mimeType, imageBase64 }),
            signal: AbortSignal.timeout(90000)
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || typeof data.translation !== "string") {
            throw new Error(data.error || `Worker failed (HTTP ${response.status}).`);
        }

        const item = {
            questionNumber,
            source: data.source || "unknown",
            cached: Boolean(data.cached),
            sharedCache: Boolean(data.sharedCache),
            extractedText: data.extractedText || "",
            translation: data.translation
        };

        results.push(item);
        console.log(
            `  OK | source: ${item.source} | cache hit: ${item.cached} | shared KV: ${item.sharedCache} | ${item.translation.length} translated characters`
        );
    } catch (error) {
        console.error(`  FAILED | ${error.message}`);
        results.push({
            questionNumber,
            error: error.message
        });
    }

    // Keep the first test gentle on Google Cloud quotas.
    if (questionNumber < END) {
        await new Promise(resolve => setTimeout(resolve, 1200));
    }
}

const outputPath = `wdu203c-translation-review-${START}-${END}.json`;
await writeFile(outputPath, JSON.stringify(results, null, 2), "utf8");

const successCount = results.filter(item => typeof item.translation === "string").length;
console.log("");
console.log(`Finished: ${successCount}/${END - START + 1} questions translated.`);
console.log(`Review file: ${outputPath}`);
