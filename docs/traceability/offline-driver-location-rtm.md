# Offline driver location traceability

Latest29November2026 repair: daily consent, persistent screen lifecycle and preview startup pass actual iOS simulator/office foreground acceptance. Original physical/background/production holds remain.

| ID | Requirement | Status | Outstanding |
|---|---|---|---|
| GPS-R01 | Record consented offline/background driver GPS using existing encrypted queue | PARTIAL | Signed/physical iOS/Android background/locked-screen/airplane-mode/restart/battery/storage acceptance; no new binary in this phase. |
| GPS-R02 | Synchronise delayed GPS through scoped canonical trip API without making old points live | VERIFIED_COMPLETE | None within bounded backend contract; full physical/native and production gates remain separate. |
| GPS-R03 | Show last known observation, age, receipt time and latest200 recorded points in existing fleet view | VERIFIED_COMPLETE | None within bounded recorded-observation office view; physical/device/provider/production holds remain in original gates. |
| GPS-R04 | Validate installed native background/offline location end to end without false continuous/live guarantees | BLOCKED | Signed/physical iOS/Android driving, permission deny/revoke, airplane mode, lock/restart/reconnect/logout/lease/device-storage acceptance. Original production NO-GO remains. |

All4 remain in coverage;2/4bounded verified. See the [repair report](../daily-driver-location-fix-20261129/README.md), [machine-readable matrix](offline-driver-location-rtm.json) and retained [earlier defect audit](../driver-location-test-20261129/README.md).
