import type { Instrumentation } from "next";

/**
 * Server errors as one JSON line each. On Cloudflare, Workers Logs indexes the fields, so
 * the dashboard can filter by `event = "request_error"`, route or digest.
 * Only the path and route are logged — never headers, cookies or bodies (personal data).
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const e = err as { message?: string; digest?: string; name?: string };
  console.error(
    JSON.stringify({
      level: "error",
      event: "request_error",
      method: request.method,
      path: request.path.split("?")[0],
      route: context.routePath,
      routeType: context.routeType,
      render: context.renderSource ?? null,
      revalidate: context.revalidateReason ?? null,
      name: e?.name ?? null,
      message: (e?.message ?? String(err)).slice(0, 500),
      digest: e?.digest ?? null,
    }),
  );
};
