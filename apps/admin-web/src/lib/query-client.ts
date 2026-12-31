import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { codeOf, isUnauthenticated, messageOf } from "./api-error";

declare module "@tanstack/react-query" {
  interface Register {
    /** `showsErrors`: the screen shows a failure itself, so there is no notification. */
    mutationMeta: { showsErrors?: boolean };
  }
}

/** Every request of the console goes through this client, so an ended session is noticed here. */
export const createQueryClient = (onSessionEnd: () => void) => {
  const leaveWhenSignedOut = (error: unknown) => {
    if (isUnauthenticated(error)) {
      onSessionEnd();
    }
  };

  return new QueryClient({
    queryCache: new QueryCache({ onError: leaveWhenSignedOut }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, _onMutateResult, mutation) => {
        leaveWhenSignedOut(error);
        if (!isUnauthenticated(error) && mutation.meta?.showsErrors !== true) {
          toast.error(messageOf(error));
        }
      },
    }),
    defaultOptions: {
      // An answer such as "not found" stays the same. Only a missing or broken one is worth a retry.
      queries: {
        retry: (count, error) => count < 2 && [undefined, "unexpected"].includes(codeOf(error)),
      },
    },
  });
};
