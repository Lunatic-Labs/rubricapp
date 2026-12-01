import { test, expect, jest, beforeEach } from "@jest/globals";
import { genericResourcePUT, genericResourceGET } from "../utility";
import { logger } from "../logger";

// This suite targets the promise CONTRACT of genericResourceFetch (exercised
// here through the exported GET/PUT wrappers): callers only attach a single
// .then() across the app, so every branch — success, server error, hard auth
// failure, and network failure — must RESOLVE (never reject) with a
// consistent { isLoaded, errorMessage } shape.

const cookieStore: Record<string, any> = {};

jest.mock("universal-cookie", () => {
  return {
    __esModule: true,
    default: class {
      get(key: string) {
        return cookieStore[key];
      }
      set() {}
      remove(key: string) {
        delete cookieStore[key];
      }
    },
  };
});

function makeComponent() {
  return { setState: jest.fn() } as any;
}

// The stubbed responses are partial Response objects, so type the mock loosely.
function fetchMock() {
  return global.fetch as jest.Mock<(...args: any[]) => Promise<any>>;
}

beforeEach(() => {
  cookieStore["access_token"] = "test-access-token";
  cookieStore["refresh_token"] = "test-refresh-token";
  cookieStore["user"] = { user_id: "42" };
  (global as any).fetch = jest.fn();
});

test("genericResourceFetch Test 1: resolves with state on a successful response", async () => {
  fetchMock().mockResolvedValue({
    headers: new Headers(),
    status: 200,
    json: async () => ({ success: true, content: {} }),
  });

  const component = makeComponent();
  const result = await genericResourcePUT("/some_endpoint", component, JSON.stringify({}));

  expect(result).toEqual({ isLoaded: true, errorMessage: null });
  expect(component.setState).toHaveBeenCalledWith({ isLoaded: true, errorMessage: null });
});

test("genericResourceFetch Test 2: resolves (does not reject) with a parsed message on a server error", async () => {
  fetchMock().mockResolvedValue({
    headers: new Headers(),
    status: 400,
    json: async () => ({ success: false, message: "ValueError: email already in use" }),
  });

  const component = makeComponent();
  const result = await genericResourcePUT("/some_endpoint", component, JSON.stringify({}));

  expect(result).toEqual({ isLoaded: true, errorMessage: "email already in use" });
});

test("genericResourceFetch Test 3: resolves (does not reject) with an errorMessage on a network failure", async () => {
  fetchMock().mockRejectedValue(new TypeError("Failed to fetch"));

  const component = makeComponent();

  // The regression this guards: genericResourceFetch used to `throw` here,
  // which rejected the promise. Nearly every caller in the app only attaches
  // .then() (no .catch()), so a reject meant an unhandled promise rejection
  // on every real network failure. It must resolve instead.
  await expect(genericResourcePUT("/some_endpoint", component, JSON.stringify({})))
    .resolves.toEqual({ isLoaded: true, errorMessage: "Failed to fetch", fetchFailed: true });

  expect(component.setState).toHaveBeenCalledWith({
    isLoaded: true,
    errorMessage: "Failed to fetch",
  });
});

test("genericResourceFetch Test 4: resolves with 'Not authenticated' when auth cookies are missing, without calling fetch", async () => {
  cookieStore["access_token"] = undefined;
  cookieStore["refresh_token"] = undefined;
  cookieStore["user"] = undefined;

  const component = makeComponent();
  const result = await genericResourceGET("/some_endpoint", "resource", component);

  expect(result).toEqual({ isLoaded: true, errorMessage: "Not authenticated" });
  expect(global.fetch).not.toHaveBeenCalled();
});

test("genericResourceFetch Test 5: resolves (does not reject) with a status-based message when the response body isn't valid JSON", async () => {
  // fetch can succeed while response.json() still throws (e.g. a proxy/502
  // page, or a truncated body) — that must resolve too, not just fetch() itself.
  // The server did answer, so it's reported as a server error, not fetchFailed.
  (global.fetch as any).mockResolvedValue({
    headers: new Headers(),
    status: 502,
    json: async () => {
      throw new SyntaxError("Unexpected token < in JSON at position 0");
    },
  });

  const component = makeComponent();
  const result = await genericResourcePUT("/some_endpoint", component, JSON.stringify({}));

  expect(result).toEqual({
    isLoaded: true,
    errorMessage: "The server is temporarily unavailable. Please try again shortly.",
  });
});

test("genericResourceFetch Test 6: only fetch failures are flagged with fetchFailed", async () => {
  fetchMock().mockResolvedValue({
    headers: new Headers(),
    status: 400,
    json: async () => ({ success: false, message: "ValueError: email already in use" }),
  });

  const component = makeComponent();
  const result = await genericResourcePUT("/some_endpoint", component, JSON.stringify({}));

  expect(result.fetchFailed).toBeUndefined();
  // The flag is never written into component state.
  for (const [state] of component.setState.mock.calls) {
    expect(state).not.toHaveProperty("fetchFailed");
  }
});

test("genericResourceFetch Test 7: a server error's request id is attached to the next error report", async () => {
  fetchMock()
    .mockResolvedValueOnce({
      status: 400,
      headers: new Headers({ "X-Request-ID": "req-from-backend-123" }),
      json: async () => ({ success: false, message: "ValueError: bad input" }),
    })
    .mockResolvedValue({ status: 200 });

  await genericResourcePUT("/some_endpoint", makeComponent(), JSON.stringify({}));
  logger.error("Saving failed");

  const reportCall = fetchMock().mock.calls.find(
    ([url]) => String(url).endsWith("/client-error")
  );
  expect(reportCall).toBeDefined();
  const report = JSON.parse((reportCall![1] as RequestInit).body as string);
  expect(report.request_id).toBe("req-from-backend-123");
  expect(report.message).toBe("Saving failed");
});
