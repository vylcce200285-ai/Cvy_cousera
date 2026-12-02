const ALLOWED_ORIGIN = "https://vylcce200285-ai.github.io";
const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
const GEMINI_API_REVISION = "2026-05-20";
const CACHE_VERSION = "wdu203c-translation-v2";
const MAX_IMAGE_BASE64_LENGTH = 7 * 1024 * 1024;

function makeResponse(body, status, origin) {
    const headers = {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Vary": "Origin"
    };

    if (origin === ALLOWED_ORIGIN) {
        headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN;
        headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
        headers["Access-Control-Allow-Headers"] = "Content-Type, X-App-Access";
        headers["Access-Control-Max-Age"] = "86400";
    }

    return new Response(JSON.stringify(body), { status, headers });
}

function getQuestionPrompt(questionNumber) {
    return `Bạn là trợ lý dịch tài liệu học WDU203c từ tiếng Anh sang tiếng Việt.

Hãy đọc trực tiếp toàn bộ chữ nhìn thấy trong ảnh câu hỏi số ${questionNumber} và dịch đầy đủ sang tiếng Việt.

YÊU CẦU BẮT BUỘC:
1. Dịch toàn bộ câu hỏi, đoạn văn, chỉ dẫn, tiêu đề, chú thích và mọi phần chữ có liên quan.
2. Dịch TẤT CẢ lựa chọn trả lời (A, B, C, D, E, F, TRUE/FALSE hoặc các lựa chọn khác), không được bỏ sót lựa chọn nào.
3. Giữ nguyên thứ tự, nhãn lựa chọn, số liệu, công thức, tên riêng, từ khóa chuyên ngành và cấu trúc của đề.
4. Trình bày rõ ràng theo dạng:
   CÂU HỎI:
   [bản dịch đầy đủ]

   CÁC LỰA CHỌN:
   A. [bản dịch]
   B. [bản dịch]
   ...
5. Nếu ảnh có bảng, sơ đồ hoặc chữ trong hình, hãy mô tả/dịch phần chữ đọc được và giữ quan hệ giữa các mục.
6. Không giải câu hỏi, không chọn đáp án đúng, không tự thêm kiến thức hoặc suy đoán phần chữ bị mờ. Chỗ không đọc rõ hãy ghi [không đọc rõ trong ảnh].
7. Không tóm tắt. Mục tiêu là giúp người học hiểu toàn bộ đề bằng tiếng Việt.`;
}

function splitTextIntoChunks(text, maxLength = 4500) {
    const paragraphs = text.split(/\n+/);
    const chunks = [];
    let current = "";

    for (const paragraph of paragraphs) {
        const pieces = paragraph.match(/[\s\S]{1,4500}/g) || [paragraph];
        for (const piece of pieces) {
            const next = current ? current + "\n" + piece : piece;
            if (next.length > maxLength && current) {
                chunks.push(current);
                current = piece;
            } else {
                current = next;
            }
        }
    }

    if (current.trim()) chunks.push(current);
    return chunks;
}

async function translateWithGoogle(imageBase64, mimeType, apiKey) {
    const visionUrl = new URL("https://vision.googleapis.com/v1/images:annotate");
    visionUrl.searchParams.set("key", apiKey);

    const visionResponse = await fetch(visionUrl.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            requests: [{
                image: { content: imageBase64 },
                features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
                imageContext: { languageHints: ["en"] }
            }]
        })
    });

    const visionData = await visionResponse.json().catch(() => ({}));
    if (!visionResponse.ok) {
        const message = visionData?.error?.message || "Google Vision OCR request failed.";
        throw new Error("Google Vision OCR: " + String(message).slice(0, 300));
    }

    const annotation = visionData?.responses?.[0];
    if (annotation?.error?.message) {
        throw new Error("Google Vision OCR: " + String(annotation.error.message).slice(0, 300));
    }

    const extractedText = String(
        annotation?.fullTextAnnotation?.text ||
        annotation?.textAnnotations?.[0]?.description ||
        ""
    ).trim();

    if (!extractedText) {
        throw new Error("OCR không đọc được chữ trong ảnh. Có thể ảnh mờ hoặc nội dung chủ yếu là hình.");
    }

    const chunks = splitTextIntoChunks(extractedText);
    const translatedChunks = [];

    for (const chunk of chunks) {
        const translateUrl = new URL("https://translation.googleapis.com/language/translate/v2");
        translateUrl.searchParams.set("key", apiKey);

        const translateResponse = await fetch(translateUrl.toString(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                q: chunk,
                source: "en",
                target: "vi",
                format: "text"
            })
        });

        const translateData = await translateResponse.json().catch(() => ({}));
        if (!translateResponse.ok) {
            const message = translateData?.error?.message || "Cloud Translation request failed.";
            throw new Error("Google Translation: " + String(message).slice(0, 300));
        }

        const translatedText = translateData?.data?.translations?.[0]?.translatedText;
        if (typeof translatedText !== "string" || !translatedText.trim()) {
            throw new Error("Google Translation không trả về nội dung hợp lệ.");
        }

        translatedChunks.push(translatedText.trim());
    }

    return {
        translation: translatedChunks.join("\n"),
        extractedText
    };
}

async function translateWithGemini(imageBase64, mimeType, questionNumber, apiKey) {
    let lastProviderError = "";
    let lastProviderStatus = 502;

    for (const model of GEMINI_MODELS) {
        let geminiResponse;

        try {
            geminiResponse = await fetch(
                "https://generativelanguage.googleapis.com/v1beta/interactions",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": apiKey,
                        "Api-Revision": GEMINI_API_REVISION
                    },
                    body: JSON.stringify({
                        model,
                        store: false,
                        input: [
                            { type: "text", text: getQuestionPrompt(questionNumber) },
                            { type: "image", data: imageBase64, mime_type: mimeType }
                        ]
                    })
                }
            );
        } catch (networkError) {
            lastProviderError = String(networkError?.message || networkError);
            lastProviderStatus = 502;
            continue;
        }

        const geminiData = await geminiResponse.json().catch(() => ({}));
        if (!geminiResponse.ok) {
            lastProviderError = geminiData?.error?.message || "Gemini API request failed.";
            lastProviderStatus = geminiResponse.status;

            if (/user location is not supported/i.test(lastProviderError)) {
                throw new Error("Gemini từ chối IP egress của Cloudflare Worker. Đây không phải lỗi Access Key.");
            }

            if ([429, 500, 502, 503, 504].includes(geminiResponse.status)) continue;
            throw new Error("Gemini API báo lỗi (" + model + "): " + String(lastProviderError).slice(0, 300));
        }

        const translation = (geminiData?.steps || [])
            .filter(step => step.type === "model_output")
            .flatMap(step => step.content || [])
            .filter(part => part.type === "text")
            .map(part => part.text || "")
            .join("\n")
            .trim();

        if (translation) return { translation, extractedText: "" };
        lastProviderError = "AI không trả về nội dung văn bản.";
    }

    throw new Error(
        "Gemini hiện chưa xử lý được yêu cầu (HTTP " + lastProviderStatus + "). " +
        String(lastProviderError).slice(0, 250)
    );
}

async function getCacheKey(questionNumber, mimeType, imageBase64) {
    const input = new TextEncoder().encode(questionNumber + "|" + mimeType + "|" + imageBase64);
    const digest = await crypto.subtle.digest("SHA-256", input);
    const hash = [...new Uint8Array(digest)]
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
    return CACHE_VERSION + ":" + questionNumber + ":" + hash;
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get("Origin") || "";

        if (origin !== ALLOWED_ORIGIN) {
            return new Response("Forbidden", { status: 403 });
        }

        if (request.method === "OPTIONS") {
            return new Response(null, {
                status: 204,
                headers: {
                    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
                    "Access-Control-Allow-Methods": "POST, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type, X-App-Access",
                    "Access-Control-Max-Age": "86400",
                    "Vary": "Origin"
                }
            });
        }

        if (request.method !== "POST") {
            return makeResponse({ error: "Method not allowed." }, 405, origin);
        }

        if (!env.APP_ACCESS_KEY) {
            return makeResponse({ error: "Worker chưa được cấu hình APP_ACCESS_KEY." }, 503, origin);
        }

        const suppliedAccessKey = request.headers.get("X-App-Access") || "";
        if (suppliedAccessKey !== env.APP_ACCESS_KEY) {
            return makeResponse({ error: "Access Key không đúng." }, 401, origin);
        }

        try {
            const body = await request.json();
            const imageBase64 = body.imageBase64;
            const mimeType = body.mimeType;
            const questionNumber = Number(body.questionNumber);

            if (!Number.isInteger(questionNumber) || questionNumber < 1 || questionNumber > 343) {
                return makeResponse({ error: "Số câu hỏi không hợp lệ." }, 400, origin);
            }

            if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) {
                return makeResponse({ error: "Ảnh phải ở định dạng PNG, JPG hoặc WebP." }, 400, origin);
            }

            if (typeof imageBase64 !== "string" || imageBase64.length < 100 ||
                imageBase64.length > MAX_IMAGE_BASE64_LENGTH ||
                !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
                return makeResponse({ error: "Dung lượng ảnh không hợp lệ hoặc quá lớn." }, 413, origin);
            }

            const cacheKey = await getCacheKey(questionNumber, mimeType, imageBase64);

            if (env.TRANSLATION_CACHE) {
                try {
                    const cachedValue = await env.TRANSLATION_CACHE.get(cacheKey);
                    if (cachedValue) {
                        try {
                            const cached = JSON.parse(cachedValue);
                            if (typeof cached.translation === "string" && cached.translation.trim()) {
                                return makeResponse({
                                    translation: cached.translation,
                                    source: cached.source || "shared-cache",
                                    cached: true,
                                    sharedCache: true
                                }, 200, origin);
                            }
                        } catch (cacheError) {
                            // Ignore a malformed cache entry and regenerate the translation.
                        }
                    }
                } catch (cacheReadError) {
                    // A temporary cache read issue should not block translation.
                    console.warn("Translation KV read failed:", cacheReadError);
                }
            }

            let result;
            let source = "";

            if (env.GOOGLE_CLOUD_API_KEY) {
                try {
                    result = await translateWithGoogle(imageBase64, mimeType, env.GOOGLE_CLOUD_API_KEY);
                    source = "google-vision-translation";
                } catch (googleError) {
                    if (!env.GEMINI_API_KEY) throw googleError;
                    result = await translateWithGemini(imageBase64, mimeType, questionNumber, env.GEMINI_API_KEY);
                    source = "gemini-fallback";
                }
            } else if (env.GEMINI_API_KEY) {
                result = await translateWithGemini(imageBase64, mimeType, questionNumber, env.GEMINI_API_KEY);
                source = "gemini-fallback";
            } else {
                return makeResponse({
                    error: "Worker thiếu GOOGLE_CLOUD_API_KEY. Hãy cấu hình Secret trong Cloudflare trước khi sử dụng OCR + dịch văn bản."
                }, 503, origin);
            }

            let sharedCache = false;
            if (env.TRANSLATION_CACHE) {
                try {
                    await env.TRANSLATION_CACHE.put(cacheKey, JSON.stringify({
                        translation: result.translation,
                        source,
                        questionNumber,
                        savedAt: new Date().toISOString()
                    }));
                    sharedCache = true;
                } catch (cacheWriteError) {
                    // Return a valid translation even when saving to KV temporarily fails.
                    console.warn("Translation KV write failed:", cacheWriteError);
                }
            }

            return makeResponse({
                translation: result.translation,
                source,
                cached: false,
                sharedCache,
                extractedText: result.extractedText || ""
            }, 200, origin);
        } catch (error) {
            return makeResponse({
                error: "Không xử lý được yêu cầu: " + String(error?.message || error).slice(0, 400)
            }, 500, origin);
        }
    }
};
