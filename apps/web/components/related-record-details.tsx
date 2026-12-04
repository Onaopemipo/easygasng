"use client";
import React, { useContext, useEffect, useState, type ReactNode } from "react";
import { api, Loading, Modal, money, Notice } from "./ui";
import { WorkspaceAccess } from "./workspace-link";
const date = (value: unknown) =>
  value && Number.isFinite(new Date(String(value)).valueOf())
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "Africa/Lagos",
      }).format(new Date(String(value)))
    : "Not recorded";
const amount = (value: unknown) =>
  value !== null && value !== undefined && Number.isFinite(Number(value))
    ? money(String(value))
    : "Unavailable";
export function RelatedOrderButton({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="record-name-link"
        data-record-open="true"
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open && (
        <RecordResourceDialog
          kind="order"
          id={id}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
export function RelatedCustomerButton({
  id,
  orderId,
  primary = false,
  children,
}: {
  id?: string;
  orderId?: string;
  primary?: boolean;
  children: ReactNode;
}) {
  const allowed = useContext(WorkspaceAccess),
    [open, setOpen] = useState(false);
  if ((!id && !orderId) || !allowed?.includes("customers"))
    return <>{children}</>;
  return (
    <>
      <button
        type="button"
        className="record-name-link"
        data-record-open={primary ? "true" : undefined}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open && (
        <RecordResourceDialog
          kind="customer"
          id={id ?? ""}
          orderId={orderId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
export function RecordResourceDialog({
  kind,
  id,
  orderId,
  onClose,
}: {
  kind: "order" | "customer";
  id: string;
  orderId?: string;
  onClose: () => void;
}) {
  const key = kind + ":" + id + ":" + (orderId ?? "");
  const [state, setState] = useState<{ key: string; data: any; error: string }>(
      { key, data: null, error: "" },
    ),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ key, data: null, error: "" });
    (async () => {
      let customerId = id;
      if (kind === "customer" && !customerId && orderId) {
        const orders = await api(
          "orders?id=" + encodeURIComponent(orderId),
          undefined,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        customerId = Array.isArray(orders)
          ? orders.find((r) => r.id === orderId)?.customer_id
          : "";
        if (!customerId)
          throw Error(
            "This customer is unavailable or you no longer have access.",
          );
      }
      const result = await api(
        (kind === "order" ? "orders?id=" : "customers.detail?id=") +
          encodeURIComponent(kind === "customer" ? customerId : id),
        undefined,
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      const data =
        kind === "order"
          ? Array.isArray(result)
            ? result.find((r) => r.id === id)
            : null
          : result?.customer?.id === customerId
            ? result
            : null;
      if (!data)
        throw Error(
          kind === "order"
            ? "This order is unavailable or you no longer have access."
            : "This customer is unavailable or you no longer have access.",
        );
      setState({ key, data, error: "" });
    })().catch((error) => {
      if (!controller.signal.aborted)
        setState({ key, data: null, error: error.message });
    });
    return () => controller.abort();
  }, [key, kind, id, orderId, attempt]);
  const current = state.key === key ? state : null,
    data = current?.data;
  const customer = kind === "customer" ? data?.customer : null;
  return (
    <Modal
      title={kind === "order" ? "Order details" : "Customer details"}
      className="record-detail-dialog"
      onClose={onClose}
    >
      {current?.error ? (
        <>
          <Notice type="error" message={current.error} />
          <button
            type="button"
            className="button secondary"
            onClick={() => retry((v) => v + 1)}
          >
            Retry details
          </button>
        </>
      ) : !data ? (
        <Loading
          label={
            kind === "order"
              ? "Loading order details"
              : "Loading customer details"
          }
        />
      ) : kind === "order" ? (
        <>
          <h3>{data.reference}</h3>
          <dl className="record-detail-fields">
            <Field label="Customer">
              <RelatedCustomerButton id={data.customer_id}>
                {data.customer_name ?? data.address?.name ?? "Not recorded"}
              </RelatedCustomerButton>
            </Field>
            <Field label="Status">
              {String(data.status ?? "Not recorded").replaceAll("_", " ")}
            </Field>
            <Field label="Payment">
              {String(data.payment_status ?? "Not recorded").replaceAll(
                "_",
                " ",
              )}
            </Field>
            <Field label="Order total">{amount(data.total_kobo)}</Field>
            <Field label="Delivery date">
              {date(
                data.delivery_date ? data.delivery_date + "T12:00:00Z" : null,
              )}
              {data.delivery_window ? " · " + data.delivery_window : ""}
            </Field>
            <Field label="Delivery address">
              {[data.address?.street, data.address?.zone]
                .filter(Boolean)
                .join(", ") || "Not recorded"}
            </Field>
            <Field label="Recipient phone">
              {data.address?.phone ?? "Not recorded"}
            </Field>
          </dl>
          <h3>Order items</h3>
          <ul className="record-item-list">
            {(data.items ?? []).map((item: any, i: number) => (
              <li key={item.id ?? i}>
                {item.name ?? "Product"} · {item.quantity} unit(s)
              </li>
            ))}
            {(data.gas_lines ?? []).map((line: any, i: number) => (
              <li key={line.id ?? i}>
                Gas refill · {Number(line.grams) / 1000} kg
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h3>{customer.name}</h3>
          <dl className="record-detail-fields">
            <Field label="Customer ID">
              {customer.public_customer_id ?? "Not recorded"}
            </Field>
            <Field label="Email">{customer.email ?? "Not recorded"}</Field>
            <Field label="Phone">
              {customer.phone ?? customer.contact_phone ?? "Not recorded"}
            </Field>
            <Field label="Joined">{date(customer.created_at)}</Field>
          </dl>
          <h3>Recent orders</h3>
          {data.orders?.length ? (
            <ul className="record-item-list">
              {data.orders.map((order: any) => (
                <li key={order.id}>
                  <RelatedOrderButton id={order.id}>
                    {order.reference}
                  </RelatedOrderButton>{" "}
                  · {String(order.status).replaceAll("_", " ")} ·{" "}
                  {amount(order.total_kobo)}
                </li>
              ))}
            </ul>
          ) : (
            <p>No orders recorded.</p>
          )}
        </>
      )}
    </Modal>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
