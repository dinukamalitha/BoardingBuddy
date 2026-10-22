"use client";

import * as React from "react";
import { SessionProvider, signIn, useSession } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

function onUnauthenticated(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    toast.info("Your session has ended. Sign in again to continue.");
    void signIn(undefined, { callbackUrl: window.location.href });
    return true;
  }
  return false;
}

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: onUnauthenticated }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        if (onUnauthenticated(error)) return;
        // Mutations can opt out (e.g. forms that show field errors inline).
        if (mutation.meta?.silent) return;
        toast.error(errorMessage(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (count, error) => {
          if (error instanceof ApiError && error.status < 500) return false;
          return count < 2;
        },
      },
    },
  });
}

/** Sends people back to sign in when Keycloak refuses to refresh their token. */
function SessionWatcher() {
  const { data } = useSession();
  React.useEffect(() => {
    if (data?.error === "RefreshTokenError") void signIn(undefined, { callbackUrl: window.location.href });
  }, [data?.error]);
  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(makeQueryClient);
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SessionProvider refetchInterval={4 * 60} refetchOnWindowFocus>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <SessionWatcher />
            {children}
            <Toaster position="top-center" />
          </TooltipProvider>
          <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
        </QueryClientProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
