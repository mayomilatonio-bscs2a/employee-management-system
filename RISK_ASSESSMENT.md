# Employee Management System — Qualitative Risk Assessment Plan

**Assessment type:** Qualitative information-security assessment  
**Method:** 5×5 Likelihood–Impact matrix  
**Scope:** The starter application's React/TypeScript frontend, Supabase Authentication, Supabase REST API, and the `ems-employees` / `ems-users` tables.  
**Assessment date:** 23 December 2026

## 1. Purpose and assessment context

This assessment identifies realistic events that could affect the confidentiality, integrity, and availability of employee information. It is intended to guide implementation priorities, document why safeguards are necessary, and provide a defensible basis for reviewing residual risk after controls are applied. The assessment is qualitative: scores are reasoned estimates based on the current design and common web-application exposure, not measured incident frequencies.

The system handles personal information. In particular, employee email addresses and phone numbers are sensitive personal information (SPI) in the context of this assessment and should be accessible only to authorized personnel with a business need.

## 2. Asset inventory

| Asset | Data / security value | Required protection |
|---|---|---|
| `ems-employees` table | Employee names, email, phone, record IDs and timestamps | Confidentiality, integrity, availability, least privilege |
| `email` field | Employee contact identifier / personal information | Admin-only visibility, validation, controlled updates |
| `phone` field | Employee contact number / personal information | Encryption at rest, admin-only visibility, secure key handling |
| Name fields (`f_name`, `m_name`, `l_name`, `ext_name`) | Identifying employee information | Validation, integrity, authorized access |
| `ems-users` table | User name, email, `is_admin` role flag | Integrity, restricted role administration |
| Login / authentication flow | Credentials, access tokens, authenticated identity | Strong authentication, secure session handling, logout |
| Role-based authorization | Admin / non-admin permissions | Server-enforced authorization; deny by default |
| Supabase REST API | Data access and mutation endpoint | Authenticated requests, RLS, least privilege, monitoring |
| Frontend / deployment configuration | Supabase URL, public anon key, build configuration | No secrets in source control; safe deployment configuration |
| Employee Add/Update form | User-supplied names, email and phone | Validation, length limits, safe error handling |

No additional employee columns are introduced by this implementation. If columns such as department, position, salary, or address are added later, they must be added to this inventory and assessed before release. Salary and home address should receive stricter access controls.

## 3. Scoring method

### Likelihood scale

| Score | Descriptor | Meaning |
|---:|---|---|
| 1 | Rare | Unlikely under normal operating conditions; exceptional circumstances required |
| 2 | Unlikely | Could occur, but not expected in ordinary operation |
| 3 | Possible | A credible event that may occur during the system's use |
| 4 | Likely | Expected to occur repeatedly or readily exploitable without controls |
| 5 | Almost certain | Expected frequently or already inherent in the current design |

### Impact scale

| Score | Descriptor | Meaning |
|---:|---|---|
| 1 | Insignificant | Negligible disruption or exposure; easily corrected |
| 2 | Minor | Limited impact affecting a small number of records or a short period |
| 3 | Moderate | Noticeable operational disruption or limited personal-data exposure |
| 4 | Major | Significant privacy harm, unauthorized disclosure, or material data corruption |
| 5 | Severe | Widespread sensitive-data compromise, major service interruption, or serious legal/reputational consequences |

### Risk calculation and action thresholds

**Risk score = Likelihood × Impact** (minimum 1, maximum 25).

| Score | Rating | Action threshold |
|---:|---|---|
| 1–4 | Low | Accept with routine monitoring; review during scheduled maintenance |
| 5–9 | Medium | Plan and implement proportionate controls; review within 90 days |
| 10–15 | High | Prioritize remediation; target completion within 30 days |
| 16–25 | Critical | Immediate containment and remediation before production use |

## 4. Threat and vulnerability register

| Asset & threat scenario | Likelihood (1–5) | Impact (1–5) | Score | Rating & action | Justification / rationale |
|---|---:|---:|---:|---|---|
| Authentication — login accepts any non-empty credentials or session is not verified | 5 | 5 | 25 | **Critical — block production release** | The original template only navigated to the dashboard. Anyone could impersonate a user, so likelihood and impact are both at the maximum. Use Supabase Auth, verify sessions, and redirect unauthenticated users. |
| Protected routes — direct URL access bypasses the login screen | 5 | 4 | 20 | **Critical — block production release** | The original layout had no session guard. A user could navigate directly to protected routes. Add route guards and enforce authorization in Supabase RLS; frontend guards alone are not a security boundary. |
| `ems-users.is_admin` — a non-admin changes their own role or creates an admin record | 4 | 5 | 20 | **Critical — immediate server-side control** | The starter SQL allowed anonymous inserts and updates. Role escalation could expose all employee data. Restrict role changes to an existing administrator and prevent users from changing their own role. |
| `ems-employees.email` and `phone` — non-admin obtains private contact details through the REST API | 4 | 4 | 16 | **Critical — immediate server-side control** | Hiding columns in the interface does not stop a user from calling the REST endpoint directly. Enforce field-level disclosure through a server-controlled view/RPC or equivalent database permissions. |
| `ems-employees.phone` — phone numbers are stored in plaintext | 4 | 4 | 16 | **Critical — encrypt before production** | The original hook submitted the phone value unchanged. A database export or unauthorized read exposes usable contact data. Use authenticated encryption, unique nonces, and server-side key management. |
| Supabase REST API — anonymous CRUD access due to permissive RLS policies | 5 | 5 | 25 | **Critical — remove permissive policies immediately** | The README's example policies explicitly allow `anon` and `authenticated` users to read and mutate both tables. Anyone with the public anon key could exploit those permissions. Replace with restrictive authenticated policies. |
| Employee form — malformed or oversized values are submitted | 4 | 3 | 12 | **High — fix within 30 days** | The starter relied mostly on browser `required` attributes. Invalid email/phone values and excessive input can damage data quality. Validate on the client and again at the database/API boundary. |
| Employee CRUD — failed API request still changes the local UI | 3 | 3 | 9 | **Medium — fix within 90 days** | Original hooks updated local state even when Supabase returned an error, creating misleading records. Update local state only after a successful response and show clear feedback. |
| Authentication session — token theft through XSS or insecure client storage | 3 | 4 | 12 | **High — fix within 30 days** | Browser-accessible storage can be read by injected scripts. Minimize token lifetime, prevent XSS, avoid unsafe HTML, and consider a backend-for-frontend with HttpOnly cookies for production. |
| Supabase API — brute-force login or request abuse due to insufficient rate controls | 3 | 4 | 12 | **High — configure within 30 days** | Publicly reachable login/API endpoints can be targeted. Enable provider rate limits, CAPTCHA or abuse protection where appropriate, and monitor authentication events. |
| Deployment configuration — private key or service-role key committed to Git | 3 | 5 | 15 | **High — prevent before deployment** | A leaked service-role key can bypass RLS. Keep service-role secrets only in trusted server environments, never in `VITE_` variables or frontend code, and rotate any exposed key. |
| Availability — Supabase outage, network failure, or API error prevents employee operations | 2 | 3 | 6 | **Medium — prepare recovery process** | The app depends on a remote database. A provider or network interruption can temporarily prevent access. Provide error states, backups, and a documented recovery procedure. |
| Data integrity — unauthorized or accidental deletion/update of employee records | 3 | 4 | 12 | **High — fix within 30 days** | CRUD operations can alter important records. Restrict mutations, confirm destructive actions, maintain backups, and consider audit logging. |

## 5. Prioritized controls and treatment plan

1. **Authentication:** Use Supabase Auth for credential verification and logout. Do not treat navigation to a protected page as proof of authentication.
2. **Authorization:** Enforce permissions in database policies or server-side functions. Admin-only navigation and hidden columns are usability controls, not substitutes for server-side authorization.
3. **Sensitive-field disclosure:** Ensure non-admin API responses do not contain `email` or `phone`. A client-side `select` list is not sufficient by itself because a user can issue a different REST request.
4. **Phone encryption:** Use AES-256-GCM or an equivalent authenticated-encryption scheme with a fresh random nonce for every encryption operation. Store the encryption key outside the browser bundle, preferably in a server-side secret store or Supabase Edge Function. Never put a real encryption secret in a `VITE_` variable because Vite embeds it in publicly downloadable frontend code.
5. **Input validation:** Validate required names, email syntax, phone format, and maximum lengths in the UI; repeat critical constraints in the database.
6. **API and database security:** Remove broad `anon` policies, enable RLS, apply least privilege, and test requests as anonymous, authenticated non-admin, and admin users.
7. **Operational safeguards:** Enable backups, monitor authentication and database activity, document incident response, and review access when staff roles change.

## 6. Residual risk and verification

A control is not considered effective merely because a button or menu item is hidden. Verification must be performed using separate anonymous, non-admin, and admin accounts and direct REST requests. Confirm that:

- Anonymous users cannot read or modify either table.
- Unauthenticated users cannot open protected routes or access protected data.
- Non-admin users cannot open the Users page, change roles, or retrieve employee email/phone through the API.
- Admin users can perform the intended employee and user-management actions.
- Phone values in the database are ciphertext, not readable phone numbers; decryption is available only to authorized application logic.
- Invalid or oversized form values are rejected and failed requests do not create false success states.

Re-score each scenario after testing. The scores in this document are **inherent/current-design estimates**; residual scores should only be entered after the corresponding controls are deployed and tested.

## 7. Defense: why these ratings were selected

The plan focuses first on risks that expose personal data or allow an attacker to impersonate an administrator. These risks received the highest impact scores because an incident could expose multiple employees' contact information, enable unauthorized changes, or undermine trust in the system. Likelihood was rated high where the original code or sample SQL directly enabled the weakness—for example, a login form that accepted any input and permissive anonymous database policies. These are not speculative, complex attacks; they follow directly from the starter implementation.

Form-validation and availability risks received lower impact or likelihood scores because they are more likely to cause data-quality problems or temporary disruption than a complete privacy breach. They still require treatment, but they do not take priority over authentication, authorization, and sensitive-data exposure.

The scoring method makes prioritization transparent: a risk is not rated critical simply because it sounds serious. Both the probability of occurrence and the consequence are considered, multiplied, and mapped to a pre-defined action threshold. After controls are implemented, the team should retest and document residual risk rather than assuming that the original score has disappeared.

---

**Important implementation note:** This assessment distinguishes UI-level masking from actual data protection. Any design that ships a decryption key inside the React/Vite bundle is not secure key management, even if it demonstrates ciphertext in the database. Production encryption must keep the key on a trusted server or managed secret service.
