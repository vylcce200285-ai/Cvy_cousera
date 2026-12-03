const ALLOWED_ORIGIN = "https://vylcce200285-ai.github.io";
const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
const GEMINI_API_REVISION = "2026-05-20";
const GEMINI_TIMEOUT_MS = 30000;

const GITHUB_REPOSITORY = "vylcce200285-ai/Cvy_cousera";
const GITHUB_CACHE_BRANCH = "translations-cache";
const GITHUB_CACHE_FOLDER = "translations/wdu203c";

function getTranslationPath(questionNumber) {
    return `${GITHUB_CACHE_FOLDER}/question-${String(questionNumber).padStart(3, "0")}.json`;
}

function getGitHubHeaders(token) {
    return {
        "Accept": "application/vnd.github+json",
        "Authorization": `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
    };
}

function decodeGitHubFileContent(encodedContent) {
    const binary = atob(String(encodedContent || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}

function encodeGitHubFileContent(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (let index = 0; index < bytes.length; index++) {
        binary += String.fromCharCode(bytes[index]);
    }
    return btoa(binary);
}

async function readSharedTranslation(questionNumber, token) {
    const path = getTranslationPath(questionNumber);
    const url = `https://api.github.com/repos/${GITHUB_REPOSITORY}/contents/${path}?ref=${encodeURIComponent(GITHUB_CACHE_BRANCH)}`;
    const response = await fetch(url, {
        method: "GET",
        headers: getGitHubHeaders(token)
    });

    if (response.status === 404) return null;
    if (!response.ok) {
        throw new Error(`GitHub cache read failed (HTTP ${response.status}).`);
    }

    const file = await response.json();
    const saved = JSON.parse(decodeGitHubFileContent(file.content));

    if (Number(saved.questionNumber) !== questionNumber ||
        typeof saved.translation !== "string" ||
        !saved.translation.trim()) {
        throw new Error("GitHub cache file has an invalid format.");
    }

    return saved;
}

async function saveSharedTranslation(questionNumber, translation, token) {
    const path = getTranslationPath(questionNumber);
    const url = `https://api.github.com/repos/${GITHUB_REPOSITORY}/contents/${path}`;
    const payload = {
        message: `Save WDU203c Vietnamese translation for question ${questionNumber}`,
        content: encodeGitHubFileContent(JSON.stringify({
            questionNumber,
            translation,
            source: "Gemini",
            savedAt: new Date().toISOString()
        }, null, 2)),
        branch: GITHUB_CACHE_BRANCH
    };

    const response = await fetch(url, {
        method: "PUT",
        headers: getGitHubHeaders(token),
        body: JSON.stringify(payload)
    });

    if (response.ok) {
        return { saved: true, conflict: false };
    }

    // Two learners may translate the same question at the same time.
    // If one request wins the first commit, reuse its saved result.
    if (response.status === 409 || response.status === 422) {
        const existing = await readSharedTranslation(questionNumber, token);
        if (existing) {
            return {
                saved: false,
                conflict: true,
                translation: existing.translation
            };
        }
    }

    const details = await response.json().catch(() => ({}));
    throw new Error(
        `GitHub cache write failed (HTTP ${response.status}): ${String(details.message || "Unknown error").slice(0, 180)}`
    );
}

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

function getRateLimitWaitSeconds(response, data) {
    const header = response.headers.get("Retry-After");
    const headerSeconds = /^\d+$/.test(header || "")
        ? Number(header)
        : (Date.parse(header) - Date.now()) / 1000;
    const retryInfo = data?.error?.details?.find(detail => detail["@type"] === "type.googleapis.com/google.rpc.RetryInfo");
    const delay = retryInfo?.retryDelay?.match(/^(\d+(?:\.\d+)?)s$/);
    const messageDelay = data?.error?.message?.match(/retry in ([0-9]+(?:\.[0-9]+)?)s/i);
    const seconds = Math.max(headerSeconds || 0, Number(delay?.[1]) || 0, Number(messageDelay?.[1]) || 0);
    return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 0;
}

export async function translateWithGemini(apiKey, prompt, source, models = GEMINI_MODELS) {
    let lastProviderError = "";
    let rateLimited = false;
    let retryAfterSeconds = 0;

    for (const model of models) {
        const timeout = AbortSignal.timeout(GEMINI_TIMEOUT_MS);
        let geminiResponse;
        let geminiData;

        try {
            geminiResponse = await fetch(
                "https://generativelanguage.googleapis.com/v1beta/interactions",
                {
                    method: "POST",
                    signal: timeout,
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": apiKey,
                        "Api-Revision": GEMINI_API_REVISION
                    },
                    body: JSON.stringify({
                        model,
                        store: false,
                        input: [
                            { type: "text", text: prompt },
                            source
                        ]
                    })
                }
            );
            geminiData = await geminiResponse.json().catch(() => null);
            timeout.throwIfAborted();
        } catch (networkError) {
            lastProviderError = timeout.aborted
                ? "Gemini phản hồi quá lâu."
                : String(networkError?.message || networkError);
            continue;
        }

        if (!geminiResponse.ok) {
            lastProviderError = geminiData?.error?.message || "Gemini API request failed.";

            if (/user location is not supported/i.test(lastProviderError)) {
                return {
                    status: 502,
                    providerBlocked: true,
                    error: "Gemini đang từ chối vị trí IP của Cloudflare Worker. Cần kiểm tra khu vực của Worker đang gọi Gemini."
                };
            }

            if (geminiResponse.status === 429) {
                rateLimited = true;
                retryAfterSeconds = Math.max(retryAfterSeconds, getRateLimitWaitSeconds(geminiResponse, geminiData));
                continue;
            }

            if ([404, 500, 502, 503, 504].includes(geminiResponse.status)) {
                continue;
            }

            return {
                status: 502,
                providerBlocked: [401, 403].includes(geminiResponse.status) || /api key (?:not valid|expired)/i.test(lastProviderError),
                error: "Gemini API báo lỗi (" + model + "): " + String(lastProviderError).slice(0, 350)
            };
        }

        if (geminiData?.status && geminiData.status !== "completed") {
            lastProviderError = "Gemini chưa hoàn tất bản dịch (" + geminiData.status + ").";
            continue;
        }

        const translation = (geminiData?.steps || [])
            .filter(step => step.type === "model_output")
            .flatMap(step => step.content || [])
            .filter(part => part.type === "text")
            .map(part => part.text || "")
            .join("\n")
            .trim();

        if (translation) return { status: 200, translation };
        lastProviderError = "AI không trả về nội dung văn bản.";
    }

    if (rateLimited) {
        return {
            status: 429,
            error: "Gemini đang giới hạn số lượt dịch. Vui lòng chờ rồi thử lại.",
            retryAfterSeconds: retryAfterSeconds || 30
        };
    }

    return {
        status: 503,
        error: "Gemini chưa xử lý được yêu cầu. " + String(lastProviderError).slice(0, 250)
    };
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
            return makeResponse({ error: "Worker chưa được cấu hình APP_ACCESS_KEY.", retryable: false }, 503, origin);
        }

        const suppliedAccessKey = request.headers.get("X-App-Access") || "";
        if (suppliedAccessKey !== env.APP_ACCESS_KEY) {
            return makeResponse({ error: "Access Key không đúng." }, 401, origin);
        }

        try {
            const body = await request.json();
            const cacheOnly = body.cacheOnly === true;
            const imageBase64 = body.imageBase64;
            const mimeType = body.mimeType;
            const questionNumber = Number(body.questionNumber);

            if (!Number.isInteger(questionNumber) || questionNumber < 1 || questionNumber > 358) {
                return makeResponse({ error: "Số câu hỏi không hợp lệ." }, 400, origin);
            }

            // Reuse a shared translation committed to the repository before calling Gemini.
            if (env.GITHUB_TOKEN) {
                try {
                    const sharedTranslation = await readSharedTranslation(questionNumber, env.GITHUB_TOKEN);
                    if (sharedTranslation) {
                        return makeResponse({
                            translation: sharedTranslation.translation,
                            source: "github-cache",
                            cached: true,
                            savedToGitHub: true
                        }, 200, origin);
                    }
                } catch (cacheReadError) {
                    // GitHub cache is optional. Continue with Gemini if GitHub is temporarily unavailable.
                    console.warn("GitHub translation cache read failed:", cacheReadError);
                }
            }

            if (cacheOnly) return makeResponse({ error: "Câu này chưa có trong kho bản dịch chung." }, 404, origin);

            // Shared translations can still be served even if the Gemini key is temporarily unavailable.
            if (!env.GEMINI_API_KEY) {
                return makeResponse({
                    error: "Worker chưa được cấu hình GEMINI_API_KEY và câu này chưa có trong kho bản dịch chung.",
                    retryable: false
                }, 503, origin);
            }

            if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) {
                return makeResponse({ error: "Ảnh phải ở định dạng PNG, JPG hoặc WebP." }, 400, origin);
            }

            if (typeof imageBase64 !== "string" || imageBase64.length < 100 ||
                imageBase64.length > 7 * 1024 * 1024 ||
                !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
                return makeResponse({ error: "Dung lượng ảnh không hợp lệ hoặc quá lớn." }, 413, origin);
            }

            const prompt = `Bạn là trợ lý dịch tài liệu học WDU203c từ tiếng Anh sang tiếng Việt.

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

            const { status, translation, error, retryAfterSeconds } = await translateWithGemini(env.GEMINI_API_KEY, prompt, {
                type: "image", data: imageBase64, mime_type: mimeType
            });
            if (!translation) return makeResponse({ error, retryAfterSeconds }, status, origin);

            let savedToGitHub = false;
            let responseTranslation = translation;
            let cached = false;

            if (env.GITHUB_TOKEN) {
                try {
                    const saveResult = await saveSharedTranslation(questionNumber, translation, env.GITHUB_TOKEN);
                    savedToGitHub = saveResult.saved || saveResult.conflict;

                    if (saveResult.conflict && saveResult.translation) {
                        responseTranslation = saveResult.translation;
                        cached = true;
                    }
                } catch (cacheWriteError) {
                    // The learner still gets the translation even when GitHub cannot save it.
                    console.warn("GitHub translation cache write failed:", cacheWriteError);
                }
            }

            return makeResponse({
                translation: responseTranslation,
                source: cached ? "github-cache" : "gemini",
                cached,
                savedToGitHub
            }, 200, origin);
        } catch (error) {
            return makeResponse({
                error: "Không xử lý được yêu cầu: " + String(error?.message || error).slice(0, 250)
            }, 500, origin);
        }
    }
};
