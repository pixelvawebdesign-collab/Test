# Security policy

## Supported code

Security fixes are accepted for the current default branch. The public GitHub Pages deployment is a static frontend and must never contain credentials, private customer data, payment secrets, or privileged service keys.

## Reporting a vulnerability

Please use GitHub's Report a vulnerability option in the repository Security tab when private vulnerability reporting is enabled. Do not publish exploit details, credentials, personal data, or an unpatched vulnerability in a public issue.

If private vulnerability reporting is unavailable, open a minimal issue asking maintainers for a private reporting channel without including exploit details.

## Secret handling

- Never commit API keys, OAuth tokens, passwords, signing keys, or production credentials.
- Keep local secrets in ignored .env.local files and use GitHub Actions secrets only for workflows that genuinely require them.
- Public frontend variables are public by design. Never put privileged credentials in NEXT_PUBLIC_*.
- Review automated dependency and CodeQL alerts before merging.
