import axios, { type AxiosError, type AxiosRequestConfig } from "axios";

/** The generated client also passes a signal that is `undefined`, which axios takes as none. */
type RequestConfig = Omit<AxiosRequestConfig, "signal"> & { signal?: AbortSignal | undefined };

/** Calls the API on the console's own address, so that the session cookie belongs to it. */
export const customInstance = async <T>(
  config: RequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  const { data } = await axios.request<T>({ ...config, ...options } as AxiosRequestConfig);
  return data;
};

export type ErrorType<T> = AxiosError<T>;
