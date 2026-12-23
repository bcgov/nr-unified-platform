# Changesets

Every PR that changes a published package adds a changeset: run `npm run changeset`, pick the package and the bump type, and describe the change for the CHANGELOG.

On `main`, the release workflow opens a "Version packages" PR. Merging it publishes the new versions to GitHub Packages.
