import React, { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { randomUUID } from "expo-crypto";
import { Card, Copy, Button, Feedback, type CustomerAPI } from "./CustomerUI";
import { NativeForm } from "./Workflows";
import {
  driverLocationState,
  startDriverLocation,
  stopDriverLocation,
} from "./driver-location";
import { fieldQueue, syncFieldQueue } from "./field-queue";
export default function DriverTripTracking({
  api,
  userId,
  visible = true,
  enabled = true,
}: {
  api: CustomerAPI;
  userId: string;
  visible?: boolean;
  enabled?: boolean;
}) {
  const [data, setData] = useState<any>(null),
    [lease, setLease] = useState<any>(null),
    [pending, setPending] = useState(0),
    [message, setMessage] = useState(""),
    [working, setWorking] = useState(false);
  const actionBusy = useRef(false);
  const scopeEpoch = useRef(0);
  const busy = useRef(false),
    mounted = useRef(true);
  async function refresh() {
    if (busy.current || !mounted.current || !enabled) return;
    busy.current = true;
    const epoch = scopeEpoch.current;
    const live = () =>
      mounted.current && scopeEpoch.current === epoch && enabled;
    try {
      const next = await api("driver.location");
      if (!live()) return;
      const state = await driverLocationState();
      if (!live()) return;
      if (
        state.lease &&
        (state.lease.userId !== userId ||
          !next.trip?.location_consent ||
          next.trip.id !== state.lease.tripId ||
          state.lease.expiresAt <= Date.now())
      )
        await stopDriverLocation();
      // Upload only this driver's trip GPS. Other field workflows retain their own recovery controls.
      const recovered = await syncFieldQueue(userId, api, undefined, true);
      if (live()) {
        setData(next);
        setLease((await driverLocationState()).lease);
        setPending(
          (await fieldQueue(userId, true)).filter((e) => e.kind === "gps")
            .length,
        );
        setMessage(recovered.conflicts.join(" ") || state.error || "");
      }
    } catch (e: any) {
      if (!live()) return;
      if ([401, 403].includes(e?.status)) {
        await stopDriverLocation();
        if (live()) {
          setLease(null);
          setMessage(
            "GPS stopped: current account authority could not be verified.",
          );
        }
        return;
      }
      if (live()) {
        try {
          setLease((await driverLocationState()).lease);
          setPending(
            (await fieldQueue(userId, true)).filter((e) => e.kind === "gps")
              .length,
          );
        } catch {
          setMessage(
            "Encrypted GPS records need review; nothing was discarded.",
          );
          return;
        }
        setMessage(
          "No confirmed connection. Consented GPS may still record locally; dispatch cannot see new points until upload.",
        );
      }
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    ++scopeEpoch.current;
    mounted.current = true;
    if (!enabled) {
      void stopDriverLocation();
      setLease(null);
      setData(null);
      return () => {
        ++scopeEpoch.current;
        mounted.current = false;
      };
    }
    void refresh();
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, 30000);
    return () => {
      ++scopeEpoch.current;
      mounted.current = false;
      clearInterval(timer);
      void stopDriverLocation();
    };
  }, [userId, enabled]);
  const trip = data?.trip;
  if (!visible) return null;
  return (
    <Card>
      <Copy>
        Driver location ·{" "}
        {lease
          ? lease.mode === "foreground"
            ? "on while app is open"
            : "recording enabled"
          : "off"}{" "}
        · {pending} pending GPS points
      </Copy>
      <Copy>
        Choose Enable driver location to share your work-trip position with the
        office. It stays on while you use other driver screens. Offline points
        are encrypted and upload after reconnection. Background recording needs
        a supported native build and phone permission; Expo Go records only
        while the app is open.
      </Copy>
      <Feedback error={message} />
      {!trip && data && (
        <Copy>
          The office starts today’s delivery day. Location controls appear here
          when your vehicle trip is ready.
        </Copy>
      )}
      {trip && (
        <>
          {
            <>
              <Button
                label={
                  lease
                    ? "Refresh location permission"
                    : "Enable driver location"
                }
                disabled={working}
                onPress={async () => {
                  if (actionBusy.current) return;
                  actionBusy.current = true;
                  setWorking(true);
                  const epoch = scopeEpoch.current;
                  const live = () =>
                    mounted.current && scopeEpoch.current === epoch && enabled;
                  try {
                    let current = await api("driver.location");
                    if (!current.trip)
                      throw new Error(
                        "The office must start today’s delivery day first.",
                      );
                    if (!current.trip.location_consent) {
                      await api("trip.location.enable", {
                        tripId: current.trip.id,
                        version: Number(current.trip.version),
                        consent: true,
                        operationKey: randomUUID(),
                      });
                      current = await api("driver.location");
                    }
                    if (!live()) return;
                    setData(current);
                    await startDriverLocation(userId, current.trip);
                    await refresh();
                  } catch (e: any) {
                    if (live()) setMessage(e.message);
                  } finally {
                    actionBusy.current = false;
                    if (mounted.current) setWorking(false);
                  }
                }}
              />
              {trip.location_consent && (
                <Button
                  label="Stop sharing location"
                  secondary
                  disabled={working}
                  onPress={async () => {
                    if (actionBusy.current) return;
                    actionBusy.current = true;
                    setWorking(true);
                    try {
                      await stopDriverLocation();
                      setLease(null);
                      await api("trip.location.revoke", {
                        tripId: trip.id,
                        operationKey: randomUUID(),
                      });
                      setData((previous: any) => ({
                        ...previous,
                        trip: { ...trip, location_consent: false },
                      }));
                      await refresh();
                    } catch {
                      setMessage(
                        "Couldn’t confirm withdrawal. Reconnect and try again to stop sharing the last recorded location.",
                      );
                    } finally {
                      actionBusy.current = false;
                      if (mounted.current) setWorking(false);
                    }
                  }}
                />
              )}
            </>
          }
          {!trip.location_consent && (
            <Copy>Location is off until you choose to enable it.</Copy>
          )}
          {data.dailyRun ? (
            <Copy>
              The office closes today’s trip after recording the remaining gas
              weight.
            </Copy>
          ) : (
            <NativeForm
              title="End trip after synchronising GPS"
              action="trip.end"
              api={async (a, d) => {
                await stopDriverLocation();
                if (
                  (await fieldQueue(userId, true)).some(
                    (e) =>
                      e.tripId === trip.id &&
                      (e.kind !== "gps" || trip.location_consent),
                  )
                )
                  throw new Error(
                    "Synchronise pending trip records before ending the trip.",
                  );
                return api(a, d);
              }}
              onDone={refresh}
              fields={[
                { name: "tripId", label: "Trip", value: trip.id },
                {
                  name: "endOdometer",
                  label: "End odometer (km)",
                  type: "number",
                },
              ]}
            />
          )}
        </>
      )}
      <Button
        label="Synchronise GPS / refresh trip"
        secondary
        onPress={refresh}
      />
    </Card>
  );
}
