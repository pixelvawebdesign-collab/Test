export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({
        service: "Test API",
        status: "ok",
        timestamp: new Date().toISOString(),
      });
    }

    return Response.json({
      name: "Test API",
      status: "ready",
      message: "Backend foundation deployed. Database and application routes are not connected yet.",
    });
  },
};
