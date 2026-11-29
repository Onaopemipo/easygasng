import React, { useState } from "react";
import { View, Switch } from "react-native";
import { Button, Card, Copy, Title, type CustomerAPI } from "./CustomerUI";
import { dailyDriverStep } from "../../packages/business-rules/src/daily-driver-guide";
import AssignmentResponseActions from "./AssignmentResponseActions";
import DriverDeparture from "./DriverDeparture";
import DailyRefill from "./DailyRefill";
import DriverProof from "./DriverProof";
export default function DailyDriverGuide({
  order,
  userId,
  api,
  decision,
  disabled,
  galleryApproved,
  refresh,
  write,
  upload,
  navigate,
  callCustomer,
}: {
  order: any;
  userId: string;
  api: CustomerAPI;
  decision?: string;
  disabled: boolean;
  galleryApproved: boolean;
  refresh: () => void | Promise<void>;
  write: (action: string, input: any) => void | Promise<void>;
  upload: () => Promise<void>;
  navigate: () => void;
  callCustomer: () => void;
}) {
  const step = dailyDriverStep(order, decision),
    [handover, setHandover] = useState(false);
  const context = { orderId: order.id, version: order.tracking_version };
  return (
    <View style={{ gap: 16 }}>
      <Card>
        <Title>
          {step.number ? `Step ${step.number} of 6 · ` : ""}
          {step.label}
        </Title>
        <Copy>
          {Number(order.daily_run.grams) / 1000} kg paid ·{" "}
          {order.address?.street}
        </Copy>
      </Card>
      {step.key === "accept" &&
        (order.assignment_response_open && !decision ? (
          <AssignmentResponseActions
            key={order.id + ":" + order.tracking_version}
            api={api}
            onDone={refresh}
            action="dispatch.respond"
            input={context}
            disabled={disabled}
          />
        ) : (
          <Copy>Contact the office to review this assignment.</Copy>
        ))}
      {step.key === "start" && (
        <DriverDeparture
          order={order}
          disabled={disabled}
          onStart={(input) => write("driver.depart", input)}
        />
      )}
      {["start", "arrive"].includes(step.key) && (
        <>
          <Button label="Directions to customer" secondary onPress={navigate} />
          <Button label="Call customer" secondary onPress={callCustomer} />
        </>
      )}
      {step.key === "arrive" && (
        <Button
          label="I’ve arrived"
          disabled={disabled}
          onPress={() =>
            write("delivery.arrived", {
              ...context,
              reason: "Driver confirms arrival at the assigned address",
            })
          }
        />
      )}
      {step.key === "weigh" && (
        <DailyRefill api={api} order={order} onSaved={() => void refresh()} />
      )}
      {step.key === "photo" && (
        <>
          <DriverProof
            key={order.attempt.id}
            userId={userId}
            order={order}
            galleryApproved={galleryApproved}
            autoUpload
            onQueued={upload}
          />
          <Button
            label="Retry photo upload"
            disabled={disabled}
            secondary
            onPress={upload}
          />
          <Copy>
            The photo uploads automatically. If connection fails, the encrypted
            photo stays on this device. Reconnect to retry; delivery stays open.
          </Copy>
        </>
      )}
      {step.key === "complete" && (
        <Card>
          <Copy>
            Refill quantity and photo are verified. Confirm the physical
            handover to finish.
          </Copy>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Switch
              accessibilityLabel="Full gas quantity physically handed over"
              value={handover}
              onValueChange={setHandover}
              disabled={disabled}
            />
            <Copy>Full gas quantity physically handed over</Copy>
          </View>
          <Button
            label="Complete delivery"
            disabled={
              disabled || !handover || order.payment_status !== "verified"
            }
            onPress={() =>
              write("driver.complete", { ...context, handover: true })
            }
          />
        </Card>
      )}
      {step.key === "done" && (
        <Copy>
          Delivery confirmed. Customer status, receipt and eligible rewards
          follow the recorded delivery.
        </Copy>
      )}
      <Button
        label="Contact office for delivery help"
        secondary
        disabled={disabled}
        onPress={() =>
          write("delivery.help", {
            ...context,
            reason:
              "Driver requested office assistance with this daily delivery",
          })
        }
      />
    </View>
  );
}
