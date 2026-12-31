import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useSignOut } from "@/api/endpoints/authentication/authentication";

/** Signs out and forgets everything that was loaded. The guard then leads to the login. */
export const useEndSession = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useSignOut({
    mutation: {
      onSuccess: () => {
        queryClient.clear();
        return router.invalidate();
      },
    },
  });
};
