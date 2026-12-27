# Implementation plan — Bunny AI provider adapter

1. Add failing Node tests for the provider adapter:
   - missing API key fails closed;
   - profile and products call only the fixed Bunny API origin with `X-API-Key`;
   - malformed JSON/schema and non-2xx responses are sanitized;
   - stock lookup validates the product ID and returns a normalized result;
   - request timeout is bounded;
   - order creation is disabled unless an explicit binding is true.
2. Implement the minimal adapter in `infra/cloudflare/shared/bunny.js` to satisfy the tests.
3. Add a worker adapter test script or extend the existing Worker test runner without adding dependencies.
4. Document the two Cloudflare secret bindings and explicitly state that the key pasted into chat must be rotated.
5. Run the Worker test suite and existing repository checks available in the execution environment.
6. Open a PR; do not merge or deploy. After the owner installs a newly rotated secret in both Workers, validate read-only profile/catalog/stock calls against Staging. Do not create a supplier order.
