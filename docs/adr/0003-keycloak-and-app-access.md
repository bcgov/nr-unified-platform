# 0003. Keycloak realm, roles and app access

- Status: Proposed
- Date: 2026-12-23
- Jira: SRS-1828 / A0, A3, A8

## Context
The header must show the app switcher only to users who can use both apps, and must show each section only to users with the right role. Both apps read roles from the OIDC token claim `profile.role`, but with different role names and different role models.

| App | App role | Token role (default) | Configured by |
|---|---|---|---|
| CATS | internal | `cats-internal-user` | `VITE_INTERNAL_USER_ROLE` |
| CATS | manager | *(no default)* | `VITE_CATS_CSSA_MANAGER_ROLE` |
| CATS | external | `identity_provider === 'bceid'` | — |
| SITE | client | `site-external-user` | `REACT_APP_SITE_EXTERNAL_USER_ROLE` |
| SITE | internal | `site-internal-user` | `REACT_APP_SITE_INTERNAL_USER_ROLE` |
| SITE | sr | `site-site-registrar` | `REACT_APP_SITE_REGISTRAR_USER_ROLE` |
| SITE | public | none of the above | — |

SITE picks one role in priority order: client > sr > internal > public.

## Decision
Working assumptions, until the open questions are answered:
- CATS and SITE use clients in **one Keycloak realm**, so the SSO session is shared and switching apps needs no second login (silent sign-in, A8).
- **The token each app receives carries the client roles of both apps.** That is what lets CATS know whether the user may use SITE, and the other way round.
- **App access rule** (implemented in `resolvePlatformNav`):
  - CATS: the user has the CATS internal role.
  - SITE (staff): the user has the SITE internal or sr role.
  - The app switcher appears only when the user has access to both. SITE client and public users never see it.
- The token role names are passed into the package as `PlatformRoleConfig`, so each app keeps feeding its own env values. The package defaults match the table above.
- When the user opens an app they cannot use, `resolvePlatformNav` returns `hasAccess: false` and the app shows an "access denied" page that links to the app they can use (A8).

## Consequences
- If the token only carries the current client's roles, the switcher can't be role-driven. Fallbacks: add a client-scope mapper so each token includes both clients' roles (preferred), or show the switcher to all staff and rely on the access-denied page.
- CATS manager has no default role name; until it is configured, no one sees Staff, which matches today's behaviour.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Are CATS and SITE clients in the same realm, in every environment? | Keycloak admin | |
| Does each app's token include the other client's roles? If not, can we add a mapper? | Keycloak admin | |
| Confirm the app access rule above (is a SITE sr always also internal?). | PO | |
| What is the CSSA manager role name per environment? | CATS dev lead | |
| Should SITE `client` users (BCeID) be on the platform header at all, or keep the current SITE header? | PO | |
