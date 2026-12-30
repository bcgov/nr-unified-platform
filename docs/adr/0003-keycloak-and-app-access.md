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
- If the token only carries the current client's roles, the switcher can't be role-driven. Fallbacks: add a client-scope mapper so each token includes both clients' roles (preferred), or show the switcher to all staff and rely on the access-denied page. This looks like the case in dev: see [Finding: each token carries only its own client's roles](#finding-each-token-carries-only-its-own-clients-roles-2026-12-29).
- CATS manager has no default role name; until it is configured, no one sees Staff, which matches today's behaviour.

## Finding: each token carries only its own client's roles (2026-12-29)

**What we saw.** Locally (SITE on :4000, CATS on :3000, both against the dev realm), a user who holds both SITE and CATS staff roles did not get the other app in the header:
- In SITE, no Applications tab and no Manage link.
- In CATS, no Site Registry tab.

**What we ruled out.** The app config is right. The SITE container has `REACT_APP_PLATFORM_NAV=true`, `REACT_APP_CATS_URL=http://localhost:3000` and `REACT_APP_CATS_INTERNAL_USER_ROLE=cats-internal-user`, the same role name CATS uses (`VITE_INTERNAL_USER_ROLE`). The access rule and the role mapping are covered by the package and app tests.

**Likely cause.** The apps sign in through different clients in the same realm: SITE through `site-web`, CATS through `cats-web`. Both use realm `forms-flow-ai` on `epd-keycloak-dev`. Keycloak's client-role mapper puts only the requesting client's roles into the `role` claim. So the `site-web` token has the user's `site-*` roles but not `cats-internal-user`, and the `cats-web` token has no `site-*` roles. The working assumption above, that each token carries both apps' roles, does not hold in dev.

**To confirm.** Signed in to the app, run this in the browser console. It prints the roles only, not the token:

```js
(() => { const k = Object.keys(sessionStorage).find(k => k.startsWith('oidc.user:')) ?? Object.keys(localStorage).find(k => k.startsWith('oidc.user:')); return JSON.parse(sessionStorage.getItem(k) ?? localStorage.getItem(k)).profile.role; })()
```

If, in SITE, the list has no `cats-*` role, the cause is confirmed.

**Fix (Keycloak admin, per environment; no app change).** Make each client's token also carry the other client's roles, in the same `role` claim:
- **Preferred: one shared client scope**, for example `srs-roles`, with two mappers of type *User Client Role*:
  - one for client `cats-web` and one for client `site-web`;
  - token claim name `role`, multivalued;
  - added to the ID token, the access token and userinfo.

  Assign the scope as a default client scope to both `cats-web` and `site-web`.
- **Or:** add one such mapper to each client, pointing at the other client.

The claim must stay a flat list of role names, as today: both apps and `resolvePlatformNav` read `profile.role` as is. After the change, a new sign-in is enough; the platform navigation in both apps then shows the other app without a code change. Phase B's shell client (B5.4) needs the same scope.

## Open questions
| Question | Owner | Answer |
|---|---|---|
| Are CATS and SITE clients in the same realm, in every environment? | Keycloak admin | Dev: yes, `forms-flow-ai` on `epd-keycloak-dev` (clients `cats-web` and `site-web`; seen in the local config, 2026-12-29). Test and prod: open. |
| Does each app's token include the other client's roles? If not, can we add a mapper? | Keycloak admin | Dev: apparently not (2026-12-29 finding above; to confirm from the token). Mapper requested: shared client scope with both clients' roles. |
| Confirm the app access rule above (is a SITE sr always also internal?). | PO | |
| What is the CSSA manager role name per environment? | CATS dev lead | |
| Should SITE `client` users (BCeID) be on the platform header at all, or keep the current SITE header? | PO | |
