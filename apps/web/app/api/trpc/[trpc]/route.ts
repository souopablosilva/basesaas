import { appRouter, createTRPCContext } from "@saas/api";
import { cookies } from "next/headers";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

async function handler(request: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: async () => {
      const jar = await cookies();
      return createTRPCContext({
        headers: request.headers,
        cookies: {
          set: (name, value, options) => {
            jar.set({ name, value, ...options });
          },
          delete: (name) => {
            jar.delete({ name, path: "/" });
          },
        },
      });
    },
  });
}

export { handler as GET, handler as POST };
