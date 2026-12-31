import { QueryClientProvider } from "@tanstack/react-query";
import { type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { useState } from "react";
import { Toaster } from "sonner";
import { createAppRouter } from "./router";
import { createQueryClient } from "@/lib/query-client";

const start = (history?: RouterHistory) => {
  const router = createAppRouter(history);
  // Asking the guard again leads to the login.
  const queryClient = createQueryClient(() => void router.invalidate());
  return { router, queryClient };
};

type AppProps = { history?: RouterHistory };

export const App = ({ history }: AppProps) => {
  const [{ router, queryClient }] = useState(() => start(history));

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster richColors />
    </QueryClientProvider>
  );
};
