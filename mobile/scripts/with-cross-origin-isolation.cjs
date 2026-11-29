function withCrossOriginIsolation(middleware) {
  return (request, response, next) => {
    response.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    middleware(request, response, next);
  };
}

module.exports = { withCrossOriginIsolation };
