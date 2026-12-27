# Security

## Report a problem privately

Please don't open a public issue for a security or privacy problem. Use GitHub's private reporting instead:

**[Report a vulnerability](https://github.com/sattiku/haqdaar/security/advisories/new)**

Say what is wrong, how to reproduce it, and what someone could do with it. Use made-up answers, never a real person's details.

This is a volunteer project. We aim to reply within a week, but can't promise it.

## What matters most here

- Anything that stores, logs or leaks a person's answers
- Anything sent to the Anthropic API beyond what [docs/privacy.md](docs/privacy.md) lists
- A way to make the model's text change an eligibility result, or show an amount that isn't in a rule file
- Getting around the request limit on `/api/explain`. Its [known limits](docs/architecture.md#rate-limiting) are documented.

A wrong or outdated scheme rule is not a security problem. Please [open a normal issue](https://github.com/sattiku/haqdaar/issues/new/choose).

## Supported version

Only the latest code on `main`.
