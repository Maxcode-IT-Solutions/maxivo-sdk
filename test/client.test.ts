import { describe, expect, it, vi } from "vitest"
import { createMaxivoClient, MaxivoError } from "../src"
import { blog, chatReply, helpArticle, jsonResponse } from "./fixtures"

const make = (fetch: typeof globalThis.fetch, extra: Partial<Parameters<typeof createMaxivoClient>[0]> = {}) =>
  createMaxivoClient({
    baseUrl: "https://cms.test/",
    projectKey: "nexiify",
    token: "mxv_live_x",
    fetch,
    validate: true,
    retries: 0,
    ...extra,
  })

describe("createMaxivoClient", () => {
  it("requires baseUrl, projectKey and token", () => {
    expect(() => createMaxivoClient({ baseUrl: "", projectKey: "p", token: "t" })).toThrow(/baseUrl/)
    expect(() => createMaxivoClient({ baseUrl: "https://x", projectKey: "", token: "t" })).toThrow(/projectKey/)
    expect(() => createMaxivoClient({ baseUrl: "https://x", projectKey: "p", token: "" })).toThrow(/token/)
  })

  it("sends auth, SDK and query headers and parses a blog", async () => {
    const fetch = vi.fn(async () => jsonResponse(200, blog))
    const result = await make(fetch, { next: { revalidate: 60, tags: ["maxivo"] } }).getBlog("how-to-choose-a-domain", {
      lang: "hi",
    })
    expect(result?.lang).toBe("hi")
    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit & { next?: unknown }]
    expect(String(url)).toBe("https://cms.test/api/public/v1/projects/nexiify/blogs/how-to-choose-a-domain?lang=hi")
    const headers = init.headers as Record<string, string>
    expect(headers.Authorization).toBe("Bearer mxv_live_x")
    expect(headers["X-Maxivo-SDK"]).toMatch(/^js\//)
    expect(init.next).toEqual({ revalidate: 60, tags: ["maxivo"] })
  })

  it("lists blogs, categories and the sitemap", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { items: [], page: 2, pageSize: 5, total: 0 }))
      .mockResolvedValueOnce(jsonResponse(200, { items: [{ slug: "a", name: "A", count: 1 }] }))
      .mockResolvedValueOnce(jsonResponse(200, { items: [{ slug: "a", langs: ["en"], updatedAt: "x" }] }))
    const client = make(fetch)
    expect((await client.listBlogs({ page: 2, pageSize: 5, category: "domains" })).page).toBe(2)
    expect(String(fetch.mock.calls[0]?.[0])).toContain("page=2&pageSize=5&category=domains")
    expect((await client.listCategories({ lang: "en" })).items).toHaveLength(1)
    expect((await client.sitemap()).items[0]?.langs).toEqual(["en"])
  })

  it("returns null for a 404 blog", async () => {
    expect(
      await make(vi.fn(async () => jsonResponse(404, { error: { code: "not_found", message: "no" } }))).getBlog("nope"),
    ).toBeNull()
  })

  it("throws MaxivoError with the API code and request id", async () => {
    const client = make(
      vi.fn(async () =>
        jsonResponse(401, { error: { code: "bad_token", message: "Invalid token" } }, { "x-request-id": "req_1" }),
      ),
    )
    const err = await client.listBlogs().catch((e: unknown) => e)
    expect(err).toBeInstanceOf(MaxivoError)
    expect(err).toMatchObject({ status: 401, code: "bad_token", requestId: "req_1", retryable: false })
  })

  it("handles non-JSON error bodies", async () => {
    const client = make(vi.fn(async () => new Response("oops", { status: 502 })))
    await expect(client.listBlogs()).rejects.toMatchObject({ status: 502, code: "http_error", retryable: true })
  })

  it("rejects responses with the wrong shape when validating", async () => {
    const client = make(vi.fn(async () => jsonResponse(200, { items: "nope" })))
    await expect(client.listBlogs()).rejects.toMatchObject({ code: "invalid_response" })
  })

  it("skips validation when turned off", async () => {
    const client = make(
      vi.fn(async () => jsonResponse(200, { anything: true })),
      { validate: false },
    )
    expect(await client.listBlogs()).toEqual({ anything: true })
  })

  it("retries network errors and 5xx, then succeeds", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(jsonResponse(503, {}))
      .mockResolvedValueOnce(jsonResponse(200, { items: [], page: 1, pageSize: 25, total: 0 }))
    const result = await make(fetch, { retries: 2 }).listBlogs()
    expect(result.total).toBe(0)
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it("does not retry 4xx", async () => {
    const fetch = vi.fn(async () => jsonResponse(400, { error: { code: "bad_lang", message: "x" } }))
    await expect(make(fetch, { retries: 3 }).listBlogs()).rejects.toMatchObject({ code: "bad_lang" })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it("reports timeouts as retryable MaxivoErrors", async () => {
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" })
    const client = make(
      vi.fn(async () => Promise.reject(timeout)),
      { timeoutMs: 5 },
    )
    await expect(client.listBlogs()).rejects.toMatchObject({ status: 0, code: "timeout", retryable: true })
  })

  it("gets a help article and lists help categories and help articles", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, helpArticle))
      .mockResolvedValueOnce(
        jsonResponse(200, { items: [{ slug: "domains", name: "Domains", count: 3, subcategories: [] }] }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { items: [], page: 1, pageSize: 25, total: 0 }))
    const client = make(fetch)
    const article = await client.getHelpArticle("setting-a-custom-dns-record", { lang: "en" })
    expect(article?.slug).toBe("setting-a-custom-dns-record")
    expect(String(fetch.mock.calls[0]?.[0])).toBe(
      "https://cms.test/api/public/v1/projects/nexiify/help/articles/setting-a-custom-dns-record?lang=en",
    )
    expect((await client.listHelpCategories()).items[0]?.slug).toBe("domains")
    const list = await client.listHelpArticles({ page: 1, pageSize: 25, category: "domains" })
    expect(list.total).toBe(0)
    expect(String(fetch.mock.calls[2]?.[0])).toContain("page=1&pageSize=25&category=domains")
  })

  it("parses nested subcategories on help categories", async () => {
    const fetch = vi.fn(async () =>
      jsonResponse(200, {
        items: [
          {
            slug: "account",
            name: "Account",
            count: 2,
            subcategories: [
              { slug: "billing", name: "Billing", count: 5 },
              { slug: "security", name: "Security", count: 1 },
            ],
          },
          { slug: "domains", name: "Domains", count: 3, subcategories: [] },
        ],
      }),
    )
    const result = await make(fetch).listHelpCategories({ lang: "en" })
    expect(result.items).toHaveLength(2)
    expect(result.items[0]?.subcategories).toEqual([
      { slug: "billing", name: "Billing", count: 5 },
      { slug: "security", name: "Security", count: 1 },
    ])
    expect(result.items[1]?.subcategories).toEqual([])
  })

  it("rejects a help category response missing subcategories when validating", async () => {
    const client = make(
      vi.fn(async () => jsonResponse(200, { items: [{ slug: "domains", name: "Domains", count: 3 }] })),
    )
    await expect(client.listHelpCategories()).rejects.toMatchObject({ code: "invalid_response" })
  })

  it("returns null for a 404 help article", async () => {
    expect(
      await make(vi.fn(async () => jsonResponse(404, { error: { code: "not_found", message: "no" } }))).getHelpArticle(
        "nope",
      ),
    ).toBeNull()
  })

  it("posts help article feedback with auth and content-type headers", async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 201 }))
    await make(fetch).submitHelpFeedback("setting-a-custom-dns-record", { lang: "en", helpful: true })
    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit]
    expect(String(url)).toBe(
      "https://cms.test/api/public/v1/projects/nexiify/help/articles/setting-a-custom-dns-record/feedback",
    )
    expect(init.method).toBe("POST")
    expect(JSON.parse(init.body as string)).toEqual({ lang: "en", helpful: true })
    const headers = init.headers as Record<string, string>
    expect(headers.Authorization).toBe("Bearer mxv_live_x")
    expect(headers["Content-Type"]).toBe("application/json")
  })

  it("throws MaxivoError when help feedback submission fails", async () => {
    const client = make(vi.fn(async () => jsonResponse(404, { error: { code: "not_found", message: "no article" } })))
    await expect(client.submitHelpFeedback("nope", { lang: "en", helpful: false })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    })
  })
})

describe("Help Center questions", () => {
  it("asks a question with POST and returns the parsed answer card", async () => {
    const fetch = vi.fn(async () => jsonResponse(200, chatReply))
    const reply = await make(fetch, { next: { revalidate: 60 } }).askChat({
      question: "how to recharge credits",
      page: "/dashboard/billing",
      lang: "en",
    })
    expect(reply.answer?.intro).toBe("Here's what I found in AI credits › Buy more credits:")
    expect(reply.answer?.videos[0]).toMatchObject({ provider: "youtube", videoId: "abc123" })

    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit & { next?: unknown }]
    expect(String(url)).toBe("https://cms.test/api/public/v1/projects/nexiify/chat/ask")
    expect(init.method).toBe("POST")
    expect(JSON.parse(init.body as string)).toEqual({
      question: "how to recharge credits",
      page: "/dashboard/billing",
      lang: "en",
    })
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer mxv_live_x")
    // Chat answers are never cached, even when the client caches blogs.
    expect(init.cache).toBe("no-store")
    expect(init.next).toBeUndefined()
  })

  it("returns 'did you mean' choices and the fallback message without an answer", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(200, { ...chatReply, band: "medium", answer: null, related: [{ id: "a", title: "A?" }] }),
      )
      .mockResolvedValueOnce(
        jsonResponse(200, { ...chatReply, band: "low", answer: null, related: [], message: "Contact support." }),
      )
    const client = make(fetch)
    expect(await client.askChat({ question: "domain not working" })).toMatchObject({
      band: "medium",
      answer: null,
      related: [{ id: "a", title: "A?" }],
    })
    expect(await client.askChat({ question: "weather" })).toMatchObject({ band: "low", message: "Contact support." })
  })

  it("does not retry a question, so it is never logged twice", async () => {
    const fetch = vi.fn(async () => jsonResponse(503, {}))
    await expect(make(fetch, { retries: 3 }).askChat({ question: "hi" })).rejects.toMatchObject({ status: 503 })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it("rejects an answer card with the wrong shape when validating", async () => {
    const client = make(vi.fn(async () => jsonResponse(200, { ...chatReply, answer: { id: "x" } })))
    await expect(client.askChat({ question: "hi" })).rejects.toMatchObject({ code: "invalid_response" })
  })

  it("passes on API errors such as questions switched off", async () => {
    const client = make(
      vi.fn(async () => jsonResponse(403, { error: { code: "chatbot_disabled", message: "Switched off." } })),
    )
    await expect(client.askChat({ question: "hi" })).rejects.toMatchObject({ status: 403, code: "chatbot_disabled" })
  })

  it("gets a clicked answer by id, uncached, and returns null once it is gone", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, chatReply))
      .mockResolvedValueOnce(jsonResponse(404, { error: { code: "not_found", message: "gone" } }))
    const client = make(fetch)
    expect((await client.getChatAnswer("chk_1", { lang: "en", page: "/dashboard" }))?.answer?.id).toBe("chk_1")
    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit]
    expect(String(url)).toBe(
      "https://cms.test/api/public/v1/projects/nexiify/chat/answer?id=chk_1&lang=en&page=%2Fdashboard",
    )
    expect(init.cache).toBe("no-store")
    expect(await client.getChatAnswer("gone")).toBeNull()
  })

  it("gets the question settings and the suggestion list", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(200, {
          enabled: true,
          welcomeTitle: "Hi!",
          fallbackMessage: "Sorry.",
          supportHref: "/support",
          starterQuestions: ["How do I buy credits?"],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          suggestions: [{ id: "s1", title: "AI credits", kind: "summary", screens: ["/dashboard/billing"] }],
        }),
      )
    const client = make(fetch)
    expect((await client.getChatConfig()).starterQuestions).toEqual(["How do I buy credits?"])
    expect(String(fetch.mock.calls[0]?.[0])).toBe("https://cms.test/api/public/v1/projects/nexiify/chat/config")
    const { suggestions } = await client.listChatSuggestions({ lang: "en" })
    expect(suggestions[0]?.screens).toEqual(["/dashboard/billing"])
    expect(String(fetch.mock.calls[1]?.[0])).toBe(
      "https://cms.test/api/public/v1/projects/nexiify/chat/suggestions?lang=en",
    )
  })

  it("posts answer feedback", async () => {
    const fetch = vi.fn(async () => jsonResponse(200, { ok: true }))
    await make(fetch).submitChatFeedback({ queryId: "q_1", chunkId: "chk_1", helpful: false })
    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit]
    expect(String(url)).toBe("https://cms.test/api/public/v1/projects/nexiify/chat/feedback")
    expect(JSON.parse(init.body as string)).toEqual({ queryId: "q_1", chunkId: "chk_1", helpful: false })
  })
})
