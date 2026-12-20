# key4chain Constitution

## Core Principles

### I. Readable, Focused Code

- Names MUST state what a value holds or what a function does.
- Functions MUST have one responsibility and SHOULD stay under 50 lines.
- Nesting MUST NOT exceed 4 levels; prefer early returns.
- Shared data SHOULD be treated as immutable; in-place mutation MUST be local and obvious.
- Comments MUST explain why, not restate what the code does.
- The project formatter and linter MUST pass with no new warnings.

Rationale: code is read far more often than it is written.

### II. Explicit Errors and Validated Boundaries

- External input (users, files, network, environment) MUST be validated where it enters.
- Errors MUST be handled or propagated; they MUST NOT be silently swallowed.
- Messages shown to users MUST NOT expose secrets or internal details.

Rationale: failures caught at the boundary are cheap to diagnose.

### III. Lean Testing

- Tests MUST cover non-trivial business logic, security-sensitive paths and data integrity.
- Every bug fix MUST include a test that fails without the fix, where the bug is reproducible
  in an automated test.
- Tests MUST check observable behavior, not implementation details.
- Each behavior SHOULD be tested once, at the cheapest level that gives real confidence.
- Integration tests are REQUIRED where correctness depends on a real boundary (storage,
  external API). End-to-end tests are limited to critical user flows.
- Trivial code (simple accessors, wiring, framework behavior) does not need dedicated tests.
- No coverage percentage is required, and test-first is optional.
- Flaky or redundant tests MUST be fixed or removed.

This principle takes precedence over general coverage targets or test-driven defaults.

Rationale: every test carries a maintenance cost and MUST earn it.

### IV. Simplicity First

- Code MUST solve a current requirement; speculative features and abstractions are prohibited.
- Standard library and platform features SHOULD be preferred over new dependencies.
- Each new dependency MUST be justified in the plan or pull request.
- An abstraction SHOULD be introduced only when repetition or variation actually exists.

Rationale: the cheapest code to maintain is code that was never written.

### V. Maintainable Structure

- Code MUST be organized by feature or domain, with explicit interfaces between modules.
- Source files SHOULD stay under 400 lines and MUST NOT exceed 800 without a stated reason.
  Test, generated and vendored files are exempt.
- Dead code, unused dependencies and commented-out blocks MUST be removed.
- A change that alters setup, behavior or a public interface MUST update its documentation.

Rationale: small, cohesive modules can be changed safely and independently.

## Quality Gates

A change is mergeable only when all of the following hold:

- Formatter, linter, type checks (where the language has them), build and tests pass.
- No secrets or credentials are committed.
- No debug output is left in production code.
- Tests required by Principle III are present.

## Development Workflow

- Changes SHOULD be small and address one concern each.
- Every change MUST be reviewed before merge; self-review of the diff is acceptable while the
  project has a single maintainer.
- Refactoring SHOULD be committed separately from behavior changes.
- Implementation plans MUST check these principles and record any justified exception.

## Governance

This constitution supersedes conflicting project practices.

- **Amendments**: propose the change with its reason, update this file, and bump the version.
  Changes that break existing work MUST include a migration note.
- **Versioning**: MAJOR for removing or redefining a principle, MINOR for adding or materially
  expanding guidance, PATCH for clarifications.
- **Compliance**: each review MUST verify the principles and quality gates. Exceptions MUST
  state the rule, the reason and the simpler alternative that was rejected.

**Version**: 1.0.0 | **Ratified**: 2026-12-19 | **Last Amended**: 2026-12-19
