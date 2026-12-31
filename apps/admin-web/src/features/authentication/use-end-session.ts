import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useSignOut } from "@/api/endpoints/authentication/authentication";

/** Signs out, forgets everything that was loaded and goes to the login. */
export const useEndSession = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useSignOut({
    mutation: {
      onSuccess: async () => {
        queryClient.clear();
        await navigate({ to: "/login" });
      },
    },
  });
};
