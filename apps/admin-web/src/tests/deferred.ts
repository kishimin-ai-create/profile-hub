type Handlers<Value> = { resolve: (value: Value) => void; reject: (error: Error) => void };

/** A promise that the test settles when it wants to. */
export const deferred = <Value>() => {
  const handlers: Handlers<Value>[] = [];
  const promise = new Promise<Value>((resolve, reject) => {
    handlers.push({ resolve, reject });
  });
  return {
    promise,
    resolve: (value: Value) => {
      handlers.forEach((each) => {
        each.resolve(value);
      });
    },
    reject: (error: Error) => {
      handlers.forEach((each) => {
        each.reject(error);
      });
    },
  };
};
