import { afterEach, describe, expect, it, vi } from "vitest"
import { api } from "../src/lib/api"

const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

// API клиент хүсэлтийг зөв зам, арга, толгой болон өгөгдөлтэй илгээж байгааг шалгана.
describe("api client", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  // API-ийн бүх функц зөв HTTP хүсэлт үүсгэж байгааг нэг бүрчлэн шалгана.
  it.each([
    ["health", () => api.health(), "/api/health", "GET", undefined],
    [
      "register",
      () =>
        api.register({
          name: "Test User",
          company: "Example Co",
          phone: "99128044",
          email: "test@example.com",
          password: "secure-password",
        }),
      "/api/auth/register/request-code",
      "POST",
      {
        name: "Test User",
        company: "Example Co",
        phone: "99128044",
        email: "test@example.com",
        password: "secure-password",
      },
    ],
    [
      "verify registration code",
      () =>
        api.verifyRegistrationCode({
          email: "test@example.com",
          code: "123456",
        }),
      "/api/auth/register/verify-code",
      "POST",
      { email: "test@example.com", code: "123456" },
    ],
    [
      "login",
      () =>
        api.login({
          role: "renter",
          email: "test@example.com",
          password: "secure-password",
        }),
      "/api/auth/login",
      "POST",
      {
        role: "renter",
        email: "test@example.com",
        password: "secure-password",
      },
    ],
    [
      "forgot password",
      () => api.forgotPassword({ email: "test@example.com" }),
      "/api/auth/forgot-password",
      "POST",
      { email: "test@example.com" },
    ],
    [
      "reset password",
      () =>
        api.resetPassword({
          email: "test@example.com",
          code: "123456",
          password: "new-password",
        }),
      "/api/auth/reset-password",
      "POST",
      {
        email: "test@example.com",
        code: "123456",
        password: "new-password",
      },
    ],
    ["dashboard", () => api.getDashboard(), "/api/dashboard", "GET", undefined],
    ["equipment", () => api.getEquipment(), "/api/equipment", "GET", undefined],
    [
      "equipment by id",
      () => api.getEquipmentById("DRL-UB-0247"),
      "/api/equipment/DRL-UB-0247",
      "GET",
      undefined,
    ],
    [
      "notifications",
      () => api.getNotifications(),
      "/api/notifications",
      "GET",
      undefined,
    ],
    ["alerts", () => api.getAlerts(), "/api/alerts", "GET", undefined],
    [
      "support request",
      () => api.sendSupportRequest({ message: "Help", team: "support" }),
      "/api/support",
      "POST",
      { message: "Help", team: "support" },
    ],
  ])(
    "sends the expected request for %s",
    async (_name, invoke, url, method, body) => {
      const fetchMock = vi.fn().mockResolvedValue(response({ ok: true }))
      vi.stubGlobal("fetch", fetchMock)

      await invoke()

      expect(fetchMock).toHaveBeenCalledOnce()
      const [requestUrl, requestInit] = fetchMock.mock.calls[0]
      expect(requestUrl).toBe(url)
      expect(requestInit?.method ?? "GET").toBe(method)
      expect(new Headers(requestInit?.headers).get("Content-Type")).toBe(
        "application/json",
      )
      expect(requestInit?.body).toBe(body ? JSON.stringify(body) : undefined)
    },
  )

  it.each([
    [
      "get search history",
      () => api.getSearchHistory("session-token"),
      "/api/search-history",
      "GET",
      undefined,
    ],
    [
      "save search history",
      () => api.saveSearchHistory("drill", "session-token"),
      "/api/search-history",
      "POST",
      { query: "drill" },
    ],
    [
      "clear search history",
      () => api.clearSearchHistory("session-token"),
      "/api/search-history",
      "DELETE",
      undefined,
    ],
    [
      "get bookings",
      () => api.getBookings("session-token"),
      "/api/bookings",
      "GET",
      undefined,
    ],
    [
      "get worksite",
      () => api.getWorksiteLocation("session-token"),
      "/api/worksite-location",
      "GET",
      undefined,
    ],
    [
      "save worksite",
      () =>
        api.saveWorksiteLocation(
          { address: "Site", coordinates: { latitude: 1, longitude: 2 } },
          "session-token",
        ),
      "/api/worksite-location",
      "PUT",
      { address: "Site", coordinates: { latitude: 1, longitude: 2 } },
    ],
    [
      "get equipment locations",
      () => api.getEquipmentMapLocations("session-token"),
      "/api/equipment-locations",
      "GET",
      undefined,
    ],
    [
      "save equipment location",
      () =>
        api.saveEquipmentMapLocation(
          "item/1",
          { address: "Site", coordinates: { latitude: 1, longitude: 2 } },
          "session-token",
        ),
      "/api/equipment/item%2F1/location",
      "PUT",
      { address: "Site", coordinates: { latitude: 1, longitude: 2 } },
    ],
  ])(
    "sends an authenticated request to %s",
    async (_name, invoke, url, method, body) => {
      const fetchMock = vi.fn().mockResolvedValue(response({ ok: true }))
      vi.stubGlobal("fetch", fetchMock)

      await invoke()

      expect(fetchMock).toHaveBeenCalledOnce()
      const [requestUrl, requestInit] = fetchMock.mock.calls[0]
      expect(requestUrl).toBe(url)
      expect(requestInit.method ?? "GET").toBe(method)
      expect(new Headers(requestInit.headers).get("Authorization")).toBe(
        ["Bearer", "session-token"].join(" "),
      )
      expect(requestInit.body).toBe(body ? JSON.stringify(body) : undefined)
    },
  )

  it("sends a booking with authorization", async () => {
    const payload = {
      equipmentId: "item-1",
      startDate: "2026-01-01",
      endDate: "2026-01-02",
      startTime: "09:00",
      endTime: "17:00",
      rentalDays: 2,
      worksiteAddress: "Site",
      coordinates: { latitude: 1, longitude: 2 },
      notes: "",
    }
    const fetchMock = vi.fn().mockResolvedValue(response({ booking: payload }))
    vi.stubGlobal("fetch", fetchMock)

    await api.createBooking(payload, "session-token")

    expect(fetchMock).toHaveBeenCalledWith("/api/bookings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: ["Bearer", "session-token"].join(" "),
      },
      body: JSON.stringify(payload),
    })
  })

  it("uploads a photo with its content type and an encoded equipment ID", async () => {
    const file = new File(["photo"], "photo.png", { type: "image/png" })
    const result = { ok: true, equipmentId: "item/1", photoUrl: "/photo.png" }
    const fetchMock = vi.fn().mockResolvedValue(response(result))
    vi.stubGlobal("fetch", fetchMock)

    await expect(
      api.uploadEquipmentPhoto("item/1", file, "session-token"),
    ).resolves.toEqual(result)
    expect(fetchMock).toHaveBeenCalledWith("/api/equipment/item%2F1/photo", {
      method: "POST",
      headers: {
        Authorization: ["Bearer", "session-token"].join(" "),
        "Content-Type": "image/png",
      },
      body: file,
    })
  })

  it.each([
    [{ message: "Denied" }, "Denied"],
    [{ message: 123 }, "Зураг хадгалж чадсангүй."],
  ])("reports photo upload errors", async (body, message) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(body, 400)))
    await expect(
      api.uploadEquipmentPhoto(
        "item",
        new File([], "photo.png"),
        "session-token",
      ),
    ).rejects.toThrow(message)
  })

  // Сервер алдаа буцаахад клиент хариуны мэдээллийг алдаа болгон дамжуулна.
  it("throws the response body for failed requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ message: "Denied" }, 401)),
    )

    await expect(api.health()).rejects.toThrow('{"message":"Denied"}')
  })

  // Алдааны хариу хоосон үед ойлгомжтой ерөнхий алдааны мессеж хэрэглэнэ.
  it("uses a fallback error when a failed response has no body", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
        new Response("", {
          status: 500,
          statusText: "Internal Server Error",
        }),
      ))

    await expect(api.health()).rejects.toThrow("Request failed")
  })
})
