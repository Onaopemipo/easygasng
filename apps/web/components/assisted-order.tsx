"use client";
import PhoneOrderPaymentActions from "./phone-order-payment-actions";
import { FieldCaption } from "./field-caption";
import { useState } from "react";
import { Search, Check, UserRound, MapPin, Package } from "lucide-react";
import { normaliseCustomerPhone } from "../../../packages/business-rules/src/customer-identity";
import { assistedRecipientPhone } from "../../../packages/business-rules/src/assisted-customer";
import "./assisted-order.css";
import { hasConfirmedDeliveryCoverage } from "../../../packages/business-rules/src/delivery-coverage";
import { api, Modal, Notice, money } from "./ui";

type DeliveryLocation = {
  id: string;
  name: string;
  branch_id: string;
  coverage: string | null;
};

const coverageHelp =
  "Choose a confirmed area that matches the caller’s address. If the correct area is pending, ask an Admin to confirm its boundary in Settings → Delivery Locations.";

export default function AssistedOrder({
  user,
  onCreated,
  onOpenOrder,
}: {
  user: any;
  onCreated: () => void;
  onOpenOrder?: (id: string) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false),
    [dirty, setDirty] = useState(false),
    [orderKind, setOrderKind] = useState("gas"),
    [query, setQuery] = useState(""),
    [matches, setMatches] = useState<any[]>([]),
    [customer, setCustomer] = useState<any>(null),
    [catalogue, setCatalogue] = useState<any>(null),
    [locationId, setLocationId] = useState(""),
    [coverageChanged, setCoverageChanged] = useState(false),
    [quote, setQuote] = useState<any>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [loadingCatalogue, setLoadingCatalogue] = useState(false),
    [key, setKey] = useState(""),
    [created, setCreated] = useState<any>(null),
    [lookedUp, setLookedUp] = useState(false);

  const locations = (
    (catalogue?.gas?.locations ?? []) as DeliveryLocation[]
  ).filter(
    (location) =>
      user.role === "owner" ||
      location.branch_id === (user.branchId ?? user.branch_id),
  );
  const selectedLocation = locations.find(
    (location) => location.id === locationId,
  );
  const locationConfirmed = hasConfirmedDeliveryCoverage(
    selectedLocation?.coverage,
  );
  const hasPendingLocations = locations.some(
    (location) => !hasConfirmedDeliveryCoverage(location.coverage),
  );

  function start() {
    setOpen(true);
    setQuery("");
    setError("");
    setMessage("");
    setDirty(false);
    setOrderKind("gas");
    setCreated(null);
    setCustomer(null);
    setMatches([]);
    setLookedUp(false);
    setCatalogue(null);
    setLocationId("");
    setKey(crypto.randomUUID());
    void loadCatalogue();
  }
  async function loadCatalogue() {
    setError("");
    setQuote(null);
    setLoadingCatalogue(true);
    try {
      setCatalogue(await api("catalogue"));
      setCoverageChanged(false);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoadingCatalogue(false);
    }
  }
  async function lookup(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setMessage("");
    setBusy(true);
    setError("");
    try {
      const r = await api("customers.lookup", { query });
      setMatches(r.customers);
      setLookedUp(true);
      setCustomer(null);
      setQuote(null);
      if (r.duplicate)
        setMessage(
          "Multiple records match. Confirm the public customer ID; records have not been merged.",
        );
      else setMessage("");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function provision(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const f = new FormData(e.currentTarget);
      const phone = normaliseCustomerPhone(query);
      if (!phone)
        throw new Error(
          "Search by the caller’s phone number before adding a new customer.",
        );
      const c = await api("customers.provisional", {
        name: f.get("name"),
        phone,
        ...(f.get("email") ? { email: String(f.get("email")) } : {}),
        branchId: f.get("branch"),
      });
      setCustomer(c);
      setDirty(false);
      setMatches([c]);
      setMessage(
        "Provisional record created. Phone ownership and account activation are not verified.",
      );
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function checkoutData(form: HTMLFormElement) {
    const f = new FormData(form);
    const location = selectedLocation;
    const phone = normaliseCustomerPhone(String(f.get("phone") ?? ""));
    if (!phone)
      throw new Error(
        "Enter a valid Nigerian mobile number for the recipient.",
      );
    if (!location || !locationConfirmed || coverageChanged) {
      throw new Error(coverageHelp);
    }
    const kg = Number(f.get("kg"));
    const product = String(f.get("product") || "");
    return {
      branchId: location.branch_id,
      reason: "Staff created this phone order at the customer’s request",
      checkout: {
        items: product
          ? [{ productId: product, quantity: Number(f.get("quantity")) }]
          : [],
        gasLines: kg > 0 ? [{ capacityKg: Number(f.get("capacity")), kg }] : [],
        address: {
          name: String(f.get("name")),
          phone,
          street: String(f.get("street")),
          zone: location.name,
          locationId: location.id,
        },
        date: String(f.get("date")),
        window: String(f.get("window")),
        paymentMethod: "card",
        instructions: "",
        idempotencyKey: key,
      },
    };
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = checkoutData(e.currentTarget);
      if (!quote) {
        const q = await api("order.assisted.quote", d.checkout);
        setQuote(q);
        setMessage("Review the server quote, then confirm the caller’s order.");
        return;
      }
      const q = quote;
      const r = await api("order.assisted.create", {
        customerId: customer.id,
        reason: d.reason,
        checkout: {
          ...d.checkout,
          ...(q
            ? {
                pricing: {
                  priceVersion: q.priceVersion,
                  feeVersion: q.feeVersion,
                  policyVersion: q.policyVersion,
                  totalKobo:
                    q.subtotalKobo + q.physicalSubtotalKobo + q.deliveryKobo,
                },
              }
            : {}),
        },
      });
      setCreated(r);
      setDirty(false);
      setMessage(
        "Phone order " +
          r.reference +
          " created for " +
          customer.public_customer_id +
          ". Send its private payment link; dispatch is held until verified payment.",
      );
      setOpen(true);
      onCreated();
    } catch (e: any) {
      if (e.code === "DELIVERY_COVERAGE_PENDING") {
        setCoverageChanged(true);
      } else {
        setError(e.message);
      }
      setQuote(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {message && !open && <Notice message={message} />}
      {created && !open && (
        <>
          <PhoneOrderPaymentActions
            orderId={created.id}
            initialLink={created.paymentLink}
          />
          <a
            className="text-link"
            href={
              "/admin/customers?customerId=" +
              encodeURIComponent(created.customer_id)
            }
          >
            Open customer profile and payment links
          </a>
        </>
      )}
      <button className="button" disabled={busy} onClick={start}>
        New phone order
      </button>
      {open && (
        <Modal
          title={created ? "Payment link ready" : "New phone order"}
          className="assisted-order-dialog"
          busy={busy}
          onClose={() => setOpen(false)}
        >
          {error && <Notice type="error" message={error} />}
          {message && !created && <Notice message={message} />}
          {created ? (
            <>
              <Notice
                message={
                  "Order " +
                  created.reference +
                  " is saved. Share its payment link to confirm the customer’s details and payment."
                }
              />
              <PhoneOrderPaymentActions
                orderId={created.id}
                initialLink={created.paymentLink}
              />
              {onOpenOrder && (
                <button
                  type="button"
                  className="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      await onOpenOrder(created.id);
                      setOpen(false);
                      setCreated(null);
                      setMessage("");
                    } catch (e: any) {
                      setError(e.message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? "Opening order…" : "Continue with order"}
                </button>
              )}
            </>
          ) : (
            <>
              <div className="phone-order-intro">
                <p>Find a customer, confirm delivery and review the total.</p>
                <ol className="phone-order-steps" aria-label="Order progress">
                  <li data-active={!customer}>
                    <span>{customer ? <Check size={14} /> : "1"}</span>Customer
                  </li>
                  <li data-active={!!customer}>
                    <span>2</span>Order details
                  </li>
                  <li data-active={!!quote}>
                    <span>3</span>Review
                  </li>
                </ol>
              </div>
              {customer ? (
                <div className="phone-customer-selected">
                  <UserRound size={20} aria-hidden="true" />
                  <div>
                    <strong>{customer.name}</strong>
                    <small>{customer.public_customer_id}</small>
                  </div>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busy}
                    onClick={() => {
                      setCustomer(null);
                      setQuote(null);
                      setError("");
                      setMessage("");
                      setDirty(false);
                    }}
                  >
                    Change customer
                  </button>
                </div>
              ) : (
                <section
                  className="phone-customer-search"
                  aria-label="Find customer"
                >
                  <form onSubmit={lookup}>
                    <label htmlFor="phone-customer-query">
                      <FieldCaption required>
                        Phone number or customer ID
                      </FieldCaption>
                    </label>
                    <div className="phone-search-row">
                      <div className="phone-search-input">
                        <Search size={18} aria-hidden="true" />
                        <input
                          id="phone-customer-query"
                          required
                          minLength={5}
                          maxLength={100}
                          disabled={busy}
                          value={query}
                          placeholder="080… or EGC-…"
                          onChange={(e) => {
                            setQuery(e.target.value);
                            setLookedUp(false);
                            setCustomer(null);
                            setMatches([]);
                            setQuote(null);
                            setError("");
                            setMessage("");
                          }}
                        />
                      </div>
                      <button
                        className="button"
                        disabled={busy || query.trim().length < 5}
                      >
                        {busy ? "Searching…" : "Find customer"}
                      </button>
                    </div>
                  </form>
                  {lookedUp && (
                    <p role="status" className="phone-order-help">
                      {matches.length
                        ? "Select the customer to continue."
                        : normaliseCustomerPhone(query)
                          ? "No customer found. Add the caller below."
                          : "No customer matches this ID. Check the ID or search by phone to add a new caller."}
                    </p>
                  )}
                  <div className="phone-customer-results">
                    {matches.map((c) => (
                      <button
                        type="button"
                        className="phone-customer-result"
                        key={c.id}
                        disabled={busy}
                        onClick={() => {
                          setCustomer(c);
                          setLocationId(c.addresses?.[0]?.location_id ?? "");
                          setQuote(null);
                          setError("");
                          setMessage("");
                          setDirty(false);
                        }}
                      >
                        <UserRound size={18} aria-hidden="true" />
                        <span>
                          <strong>{c.name}</strong>
                          <small>{c.public_customer_id}</small>
                        </span>
                        <span aria-hidden="true">→</span>
                      </button>
                    ))}
                  </div>
                  {!customer &&
                    lookedUp &&
                    matches.length === 0 &&
                    normaliseCustomerPhone(query) && (
                      <form
                        onSubmit={provision}
                        data-unsaved={dirty || undefined}
                        onChange={() => setDirty(true)}
                        className="phone-new-caller"
                      >
                        <h3>New caller</h3>
                        <div className="phone-order-grid">
                          <label>
                            <FieldCaption required>Name</FieldCaption>
                            <input
                              required
                              name="name"
                              minLength={2}
                              disabled={busy}
                            />
                          </label>
                          <label>
                            <FieldCaption required>Branch</FieldCaption>
                            <select name="branch" required disabled={busy}>
                              {[
                                ...new Set(
                                  locations.map(
                                    (location) => location.branch_id,
                                  ),
                                ),
                              ].map((branch) => (
                                <option key={branch} value={branch}>
                                  {branch}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <p className="phone-order-help">
                          The customer confirms their details on the private
                          payment form.
                        </p>
                        <button
                          className="button secondary"
                          disabled={
                            busy || loadingCatalogue || !locations.length
                          }
                        >
                          {busy ? "Adding…" : "Add customer"}
                        </button>
                      </form>
                    )}
                </section>
              )}
              {customer && (
                <form
                  key={customer.id}
                  onSubmit={submit}
                  data-unsaved={dirty || undefined}
                  data-submit-pending={busy || undefined}
                  onChange={() => {
                    setQuote(null);
                    setDirty(true);
                  }}
                  className="phone-order-form"
                >
                  <fieldset disabled={busy}>
                    <legend>
                      <MapPin size={17} aria-hidden="true" />
                      Delivery details
                    </legend>
                    <div className="phone-order-grid">
                      <label>
                        <FieldCaption required>Recipient name</FieldCaption>
                        <input
                          required
                          name="name"
                          autoComplete="name"
                          defaultValue={customer.name}
                        />
                      </label>
                      <label>
                        <FieldCaption required>Recipient phone</FieldCaption>
                        <input
                          required
                          type="tel"
                          name="phone"
                          autoComplete="tel"
                          placeholder="080… or +234…"
                          defaultValue={assistedRecipientPhone(customer, query)}
                          aria-describedby={
                            !assistedRecipientPhone(customer, query)
                              ? "phone-recipient-help"
                              : undefined
                          }
                        />
                        {!assistedRecipientPhone(customer, query) && (
                          <small id="phone-recipient-help">
                            No saved phone. Enter the recipient’s mobile number.
                          </small>
                        )}
                      </label>
                      <label className="phone-full-width">
                        <FieldCaption required>House address</FieldCaption>
                        <textarea
                          name="street"
                          required
                          minLength={8}
                          rows={2}
                          defaultValue={customer.addresses?.[0]?.street ?? ""}
                        />
                      </label>
                      <label className="phone-full-width">
                        <FieldCaption required>Delivery area</FieldCaption>
                        <select
                          name="location"
                          value={selectedLocation?.id ?? ""}
                          disabled={busy || loadingCatalogue}
                          onChange={(event) => {
                            setLocationId(event.target.value);
                            setCoverageChanged(false);
                            setError("");
                          }}
                          aria-describedby={
                            hasPendingLocations || coverageChanged
                              ? "assisted-coverage-help"
                              : undefined
                          }
                          required
                        >
                          <option value="">
                            {loadingCatalogue
                              ? "Loading delivery areas…"
                              : "Choose a confirmed delivery area"}
                          </option>
                          {locations.map((location) => {
                            const confirmed = hasConfirmedDeliveryCoverage(
                              location.coverage,
                            );
                            return (
                              <option
                                key={location.id}
                                value={location.id}
                                disabled={!confirmed}
                              >
                                {location.name}
                                {confirmed ? "" : " (coverage pending)"}
                              </option>
                            );
                          })}
                        </select>
                      </label>
                    </div>
                    {(hasPendingLocations || coverageChanged) && (
                      <div id="assisted-coverage-help">
                        <Notice
                          type={coverageChanged ? "error" : undefined}
                          message={
                            coverageChanged
                              ? `Coverage for this area has changed. Refresh the delivery areas. ${coverageHelp}`
                              : coverageHelp
                          }
                        />
                      </div>
                    )}
                    {(!catalogue || hasPendingLocations || coverageChanged) && (
                      <button
                        type="button"
                        className="button secondary"
                        disabled={busy || loadingCatalogue}
                        onClick={loadCatalogue}
                      >
                        Refresh delivery areas
                      </button>
                    )}
                  </fieldset>
                  <fieldset disabled={busy}>
                    <legend>
                      <Package size={17} aria-hidden="true" />
                      Order details
                    </legend>
                    <div className="phone-order-grid">
                      <label className="phone-full-width">
                        <FieldCaption required>Order type</FieldCaption>
                        <select
                          value={orderKind}
                          onChange={(e) => setOrderKind(e.target.value)}
                        >
                          <option value="gas">Gas refill</option>
                          <option value="product">Products</option>
                          <option value="both">Gas and products</option>
                        </select>
                      </label>
                      {orderKind !== "product" && (
                        <>
                          <label>
                            <FieldCaption required>
                              Cylinder capacity (kg)
                            </FieldCaption>
                            <input
                              required
                              name="capacity"
                              type="number"
                              min="0.5"
                              step="0.5"
                              defaultValue="12.5"
                            />
                          </label>
                          <label>
                            <FieldCaption required>
                              Gas quantity (kg)
                            </FieldCaption>
                            <input
                              required
                              name="kg"
                              type="number"
                              min="0.5"
                              step="0.5"
                              defaultValue="6"
                            />
                          </label>
                        </>
                      )}
                      {orderKind !== "gas" && (
                        <>
                          <label>
                            <FieldCaption required>Product</FieldCaption>
                            <select name="product" required>
                              <option value="">Choose a product</option>
                              {(catalogue?.products ?? [])
                                .filter(
                                  (p: any) =>
                                    p.published && p.category !== "Gas refills",
                                )
                                .map((p: any) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} · {money(p.price_kobo)}
                                  </option>
                                ))}
                            </select>
                          </label>
                          <label>
                            <FieldCaption required>
                              Product quantity
                            </FieldCaption>
                            <input
                              required
                              name="quantity"
                              type="number"
                              min="1"
                              max="20"
                              defaultValue="1"
                            />
                          </label>
                        </>
                      )}
                      <label>
                        <FieldCaption required>Delivery date</FieldCaption>
                        <input
                          name="date"
                          type="date"
                          required
                          defaultValue={new Intl.DateTimeFormat("en-CA", {
                            timeZone: "Africa/Lagos",
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          }).format(new Date())}
                        />
                      </label>
                      <label>
                        <FieldCaption required>Delivery window</FieldCaption>
                        <select name="window" required>
                          <option value="">Choose a window</option>
                          {String(catalogue?.windows ?? "")
                            .split(",")
                            .map((w) => w.trim())
                            .filter(Boolean)
                            .map((w) => (
                              <option key={w}>{w}</option>
                            ))}
                        </select>
                      </label>
                    </div>
                  </fieldset>
                  <div className="phone-order-footer">
                    <div aria-live="polite">
                      {quote ? (
                        <>
                          <span>Quoted total</span>
                          <strong>
                            {money(
                              quote.subtotalKobo +
                                quote.physicalSubtotalKobo +
                                quote.deliveryKobo,
                            )}
                          </strong>
                          <small>
                            Gas {money(quote.subtotalKobo)} · Products{" "}
                            {money(quote.physicalSubtotalKobo)} · Delivery{" "}
                            {money(quote.deliveryKobo)}
                          </small>
                        </>
                      ) : (
                        <>
                          <strong>Review before creating</strong>
                          <small>
                            The total includes delivery. Payment is completed by
                            the customer.
                          </small>
                        </>
                      )}
                    </div>
                    <button
                      className="button"
                      disabled={
                        busy ||
                        loadingCatalogue ||
                        !locationConfirmed ||
                        coverageChanged
                      }
                    >
                      {busy
                        ? "Checking…"
                        : quote
                          ? "Confirm quoted order"
                          : "Review order"}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
