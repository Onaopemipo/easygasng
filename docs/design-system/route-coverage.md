# Route and component coverage

All discovered routes, roles and states remain in scope; zero exclusions. Route existence is not acceptance. The existing five unmounted legacy-table gaps remain open.

The final browser evidence records280 successful observations:62 admin route/theme scans,50 public/detail route/theme scans,98 canonical role/theme/width cases,56 public/auth viewport cases and14 registration cases. Seven widths:320,375,390,768,1024,1440,1920. All final role samples have no page-level horizontal overflow. Automated rendered contrast covers flat visible text, excluding gradients/artwork, closed details and hidden content.

| Route | Family | Evidence status |
|---|---|---|
| /admin | dashboard | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/orders | orders | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/pos | shop | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/customers | people | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/support | support | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/products | products | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/inventory | inventory | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/cylinders | inventory | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/bundles | campaigns | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/deliveries | board | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/vehicles | people | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/bookings | calendar | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/services | campaigns | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/technicians | people | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/drivers | people | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/quotations | finance | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/finance | finance | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/reconciliation | finance | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/credits | finance | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/reports | analytics | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/campaigns | campaigns | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/recommendations | campaigns | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/testimonials | campaigns | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/staff | people | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/approvals | approvals | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/settings | settings | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/operations | approvals | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/incidents | board | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/policies | settings | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/audit | audit | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /admin/readiness | readiness | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /account | dashboard | PARTIAL |
| /notifications | audit | PARTIAL |
| /account-settings | settings | PARTIAL |
| /services | campaigns | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /bookings | calendar | PARTIAL |
| /consumption | analytics | PARTIAL |
| /orders | orders | PARTIAL |
| /wallet | finance | PARTIAL |
| /purchase-credit | finance | PARTIAL |
| /rewards | rewards | PARTIAL |
| /schedules | plans | PARTIAL |
| /recurring | plans | PARTIAL |
| /refill | rewards | PARTIAL |
| /help | faq | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /support | support | PARTIAL |
| / | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /about | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /gas-order | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /combined-checkout | public/auth/commerce | NOT_RUN |
| /products | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /products/:id | public/auth/commerce | REPRESENTATIVE_DETAIL_INSTANCES_BOTH_THEMES |
| /services/:id | public/auth/commerce | REPRESENTATIVE_DETAIL_INSTANCES_BOTH_THEMES |
| /how-it-works | public/auth/commerce | NOT_RUN |
| /business | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /contact | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /delivery | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /privacy | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /terms | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /cart | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /checkout | public/auth/commerce | NOT_RUN |
| /login | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /register | public/auth/commerce | PARTIAL |
| /forgot-password | public/auth/commerce | NOT_RUN |
| /reset-password | public/auth/commerce | NOT_RUN |
| /accept-invitation | public/auth/commerce | NOT_RUN |
| /verify-email | public/auth/commerce | NOT_RUN |
| /activate | public/auth/commerce | NOT_RUN |
| /phone-order | public/auth/commerce | NOT_RUN |
| /payment-request | public/auth/commerce | NOT_RUN |
| /payment-return | public/auth/commerce | NOT_RUN |
| /track | public/auth/commerce | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /policies | policy | RENDERED_BASELINE_AND_FINAL_BOTH_THEMES |
| /refund | policy | NOT_RUN |
| /cancellation | policy | NOT_RUN |
| /service-terms | policy | NOT_RUN |
| /warranty | policy | NOT_RUN |
| /credit-terms | policy | NOT_RUN |
| /loyalty-terms | policy | NOT_RUN |

Canonical roles: owner, finance, manager, driver, technician, customer, commercial. No invented roles. Accepted invitations retain customer privileges while access approval is pending; this visual state remains unrun.

Native screen inventory: appearance, bookings, branch-dispatch, cart, checkout, combined-checkout, conversations, customer-quotations, customer-testimonials, customer-workspaces, cylinders, detail, entry-link, finance-work, gas-order, home, invoices, login, more, native-workspaces, notifications, orders, owner-approvals, owner-audit, owner-finance, owner-notifications, owner-operations, owner-profile, owner-reports, payment, products, public-info, public-policies, recovery, retail-pos, rewards, sales-customers, services, smart-refill, support, technicians-management, wallet.

Native device/assistive checks and live OS theme changes are **NOT RUN**. Baseline native prebuild succeeded but Hermes/CocoaPods binary setup failed with ENOSPC; exports pass. Browser connection closed after the saved final admin/role sweeps, leaving remaining recovery/token/checkout/state screenshots open. Before/after customer route screenshots exist, but the last shared avatar/count corrections are verified at customer/commercial role homes rather than a second complete customer-route sweep. These gaps remain in the acceptance denominator.

Final follow-up: four healthy public navigation/footer keyboard-focus cases in light/dark pass at3:1; eight captures (initial error shell+healthy fixture) bring saved screenshots to490. Other route/state/native gaps remain open. See evidence/focus-executed.json.
