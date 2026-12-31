import axios, { type AxiosError, type AxiosRequestConfig } from "axios";

type RequestConfig = Omit<AxiosRequestConfig, "signal"> & { signal?: AbortSignal | undefined };

/** Calls the API on the console's own address, so that the session cookie belongs to it. */
export const customInstance = async <T>(
  { signal, ...config }: RequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  const { data } = await axios.request<T>({ ...config, ...(signal && { signal }), ...options });
  return data;
};

export type ErrorType<T> = AxiosError<T>;
