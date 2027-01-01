import { AxiosError, type AxiosResponse } from "axios";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createQueryClient } from "./query-client";

const failure = (code: string) =>
  new AxiosError("", "", undefined, undefined, {
    data: { error: { code, message: "", fields: [] } },
  } as AxiosResponse);

const onSessionEnd = vi.fn<() => void>();
const notify = vi.spyOn(toast, "error");

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

const load = async (error: unknown) => {
  const queryFn = vi.fn<() => Promise<never>>().mockRejectedValue(error);
  const result = createQueryClient(onSessionEnd)
    .fetchQuery({ queryKey: ["projects"], queryFn })
    .catch(() => undefined);
  await vi.runAllTimersAsync();
  await result;
  return queryFn;
};
const save = async (error: unknown, meta = {}) => {
  const client = createQueryClient(onSessionEnd);
  const mutation = client.getMutationCache().build(client, {
    mutationFn: () => Promise.reject(error as Error),
    meta,
  });
  await mutation.execute(undefined).catch(() => undefined);
};

describe("loading", () => {
  test.each([
    ["without a connection", new AxiosError()],
    ["when the server has a problem", failure("unexpected")],
  ])("is tried three times %s", async (_, error) => {
    expect(await load(error)).toHaveBeenCalledTimes(3);
  });

  test("is not tried again after a clear answer", async () => {
    expect(await load(failure("not_found"))).toHaveBeenCalledTimes(1);
    expect(onSessionEnd).not.toHaveBeenCalled();
  });

  test("notices that the session has ended", async () => {
    expect(await load(failure("unauthenticated"))).toHaveBeenCalledTimes(1);
    expect(onSessionEnd).toHaveBeenCalledOnce();
  });
});

test("loading again stays where it is when the session has ended", async () => {
  const client = createQueryClient(onSessionEnd);
  client.setQueryData(["projects"], ["an invented project"]);

  await client
    .fetchQuery({
      queryKey: ["projects"],
      queryFn: () => Promise.reject(failure("unauthenticated")),
    })
    .catch(() => undefined);

  expect(onSessionEnd).not.toHaveBeenCalled();
});

describe("saving", () => {
  test("tells a failure in a notification", async () => {
    await save(failure("unexpected"));

    expect(notify).toHaveBeenCalledOnce();
    expect(onSessionEnd).not.toHaveBeenCalled();
  });

  test("leaves the failure to a screen that shows it itself", async () => {
    await save(failure("unexpected"), { showsErrors: true });

    expect(notify).not.toHaveBeenCalled();
  });

  test("leaves an ended session to a screen that shows it itself, so that no input is lost", async () => {
    await save(failure("unauthenticated"), { showsErrors: true });

    expect(onSessionEnd).not.toHaveBeenCalled();
  });

  test("notices that the session has ended, and says nothing else", async () => {
    await save(failure("unauthenticated"));

    expect(onSessionEnd).toHaveBeenCalledOnce();
    expect(notify).not.toHaveBeenCalled();
  });
});
