# Operational note audit and scope

Routine commentary is optional across the shared web ActionForm/OperationForm/ServiceForm, native NativeForm, admin order dialog, legacy tracking workspace and canonical server actions. The policy uses exact action/field/status keys, not label matching or a global removal of required validation.

| Action / field | Routine path | Exception / substantive evidence retained |
| --- | --- | --- |
| order.transition / note | accepted, preparing, assigned, out_for_delivery: omitted, blank, whitespace or short comment accepted | cancelled and delivery_failed: actual reason/details still required; failure category remains required |
| dispatch.assign / reason | Optional initial assignment commentary | dispatch.reassign retains at least10-character reason and return/reconciliation controls |
| delivery.pickup, delivery.arrived / reason | Optional commentary | Exact manifest, assigned driver, acceptance, metered custody, current version and state checks unchanged |
| delivery.reschedule / reason | Optional commentary | Valid date/window, capacity and physical-return controls unchanged |
| delivery.help, delivery.return / reason | Required exception/return detail | No physical return or problem evidence fabricated |
| booking.transition / reason | confirmed, assigned, en_route, in_progress: optional | failed: required; assigned/qualified provider, accepted assignment, status and schedule guards retained |
| booking.work.start / reason | Optional commentary | Actual paid/approved work authority and current version remain required |
| booking.reschedule / reason | Optional commentary | Valid available slot/preferred time, policy and version required |
| booking.acknowledge, booking.settlement.consent / notes | Optional when the customer explicitly accepts | Required concern/explanation when declined; owning customer, exact report/settlement and financial approval remain required |
| pos.close / note | Optional for balanced actual cash count | A variance requires explanation. Counted cash, server expected cash and independent verification retained |
| Customer ordering, addresses, booking additional instructions | Already optional | Address, phone, quantity, payment and scheduling details unchanged |
| LPG issue/receipt/dispense/return, meter renewal, product custody, cylinder/qualification forms | Actual measurement/evidence fields retained | These are not routine commentary. The user's prior choice to enter actual measured details remains in force |
| Service assessment/quotation scope/checklist/report/photo description | Findings/scope/evidence retained | Optional notes do not remove the actual work description, safety results or photo consent |
| Settings, staff privileges, approval decisions, corrections, refund/cancellation/discrepancy, incident resolution, safety review | Decision/exception evidence retained | Existing authorisation, reauthentication and independent review preserved |
| Support/internal-note creation; explicit trip note event | The note is the record's content | Empty records remain invalid; sending an empty message or note is not an operational update |

The immutable history records a server-authored action description when optional commentary is omitted. It is not presented as a user-supplied measurement, calibration certificate, physical receipt or safety attestation. Supplied short comments are trimmed and retained. Existing maximum lengths, type checks, operation identities and replay conflicts remain.

No database migration or credential/role change is needed. Existing rows and old client payloads remain compatible. Production NO-GO, actual-import hold, retain-all and physical/signed-device/provider gates remain unchanged.
