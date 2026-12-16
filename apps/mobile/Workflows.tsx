import { operationNoteRequired } from "../../packages/business-rules/src/operation-notes";
import { showFormField, simpleFormValues, requiredFormField } from "../../packages/business-rules/src/form-simplicity";
import { NextRow, NextList, NextIcon } from "./MobileNextUI";
import { useTheme } from "./theme";
import {
  Feedback,
  FocusedFormContext,
  ScreenTitleContext,
  usePrivateReadCache,
} from "./CustomerUI";
import { friendlyMessage } from "../../packages/business-rules/src/friendly-message";
import { PASSWORD_MIN_LENGTH } from "../../packages/business-rules/src/password-policy";
import { EasyGasLoader } from "./EasyGasLoader";
import {
  Card as CustomerCard,
  Copy as CustomerCopy,
  Title as CustomerTitle,
} from "./CustomerUI";
import * as SecureStore from "expo-secure-store";
import React, { useState, useEffect, useRef, useContext } from "react";
import {
  AppState,
  Image,
  Switch,
  StyleSheet,
  type ImageURISource,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { SUPPORT_REFRESH_MS } from "../../packages/business-rules/src/support-refresh";
import { View, Pressable } from "./surfaces";
import {
  FieldCaption,
  fieldAccessibilityLabel,
  Text,
  TextInput,
} from "./typography";
import { ContextSheet } from "./ContextSheet";
import { randomUUID } from "expo-crypto";
type API = (action: string, data?: any) => Promise<any>;
type Field = {
  name: string;
  label: string;
  value?: any;
  required?: boolean;
  essential?: boolean;
  preservedValue?: unknown;
  booleanDecision?: boolean;
  type?:
    | "email"
    | "number"
    | "password"
    | "checkbox"
    | "text"
    | "hidden"
    | "textarea";
  options?: { value: string; label: string }[];
};
export function NativeForm({
  api,
  action,
  title,
  fields,
  onDone,
  draftKey,
  recordVersion,
  review,
  prepareReview,
  reviewKey,
  disabled = false,
  onValuesChange,
  preserveBlankNumbers = false,
  submitLabel,
  reviewLabel,
  feedbackResetKey,
  collapsedFields = [],
}: {
  api: API;
  action: string;
  title: string;
  fields: Field[];
  onDone?: (result?: any) => void;
  draftKey?: string;
  recordVersion?: number;
  review?: (values: Record<string, any>) => React.ReactNode;
  prepareReview?: (values: Record<string, any>) => Promise<void>;
  reviewKey?: string;
  disabled?: boolean;
  onValuesChange?: (values: Record<string, any>) => void;
  preserveBlankNumbers?: boolean;
  submitLabel?: string;
  reviewLabel?: string;
  feedbackResetKey?: number;
  collapsedFields?: string[];
}) {
  const s = useSColours();

  const [formOpen, setFormOpen] = useState(false),
    focusedForm = useContext(FocusedFormContext);
  const focusedAction =
    /^(account\.(update|password|session|verification|verify)|preferences\.|reauth$|address\.|privacy\.|schedule\.|cylinder\.|order\.|trip\.|bulk\.|manifest\.|fleet\.|dispatch\.|delivery\.|doorstep\.|service\.material\.|booking\.(assessment|transition|report|quote|work|completion|cash|safety|cancel|reschedule|feedback|refund|settlement|wallet|acknowledge))/.test(
      action,
    );
  const { colors } = useTheme(),
    sheetTitle = useContext(ScreenTitleContext);
  const simpleFields = fields.map(f => collapsedFields.includes(f.name) ? { ...f, required: false } : f);
  const [values, setValues] = useState<Record<string, any>>(() =>
      Object.fromEntries(
        fields.map((f) => [
          f.name,
          f.value ?? (f.type === "checkbox" ? false : ""),
        ]),
      ),
    ),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    setMessage("");
  }, [feedbackResetKey]);
  const [reviewed, setReviewed] = useState<Record<string, any> | null>(null);
  const [openOption, setOpenOption] = useState<string | null>(null);
  const [optionQuery, setOptionQuery] = useState("");
  useEffect(() => {
    onValuesChange?.(values);
  }, [values]);
  const submitting = useRef(false);
  const currentReviewKey = useRef(reviewKey);
  currentReviewKey.current = reviewKey;
  useEffect(() => {
    setReviewed(null);
  }, [reviewKey]);
  const [draftReady, setDraftReady] = useState(!draftKey),
    [draftConflict, setDraftConflict] = useState(false);
  useEffect(() => {
    let live = true;
    if (!draftKey) return;
    SecureStore.getItemAsync(draftKey)
      .then((raw) => {
        if (!live) return;
        if (raw) {
          const draft = JSON.parse(raw);
          if (draft.values && typeof draft.values === "object") {
            setValues(draft.values);
            if (draft.recordVersion !== recordVersion) {
              setDraftConflict(true);
              setMessage(
                "A saved draft belongs to an earlier booking version. Review it before submitting against the current record.",
              );
            }
          }
        }
        setDraftReady(true);
      })
      .catch(() => {
        if (live) {
          setMessage(
            "The encrypted service draft could not be read. It has not been discarded.",
          );
          setDraftReady(false);
        }
      });
    return () => {
      live = false;
    };
  }, [draftKey]);
  useEffect(() => {
    if (draftKey && draftReady && !draftConflict)
      SecureStore.setItemAsync(
        draftKey,
        JSON.stringify({ recordVersion, values }),
      ).catch(() =>
        setMessage("The service draft could not be saved on this device."),
      );
  }, [values, draftKey, draftReady, draftConflict, recordVersion]);
  const pendingOperation = useRef<{ fingerprint: string; key: string } | null>(
    null,
  );
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const form = (
    <View style={focusedForm || focusedAction ? { gap: 16 } : s.card}>
      {sheetTitle !== title && !(focusedAction && !focusedForm) && (
        <Text
          style={[
            s.heading,
            { color: colors.text, fontSize: 19, lineHeight: 25 },
          ]}
        >
          {title}
        </Text>
      )}
      {!reviewed &&
        simpleFields
          .filter(
            (f) =>
              f.type !== "hidden" &&
              showFormField(action, f, values),
          )
          .map((f) => {
            const required = requiredFormField(action, f, values, f.required ?? f.type !== "checkbox");
            return (
              <View key={f.name}>
                <FieldCaption style={s.label} required={required}>
                  {f.label}
                </FieldCaption>
                {f.options ? (
                  <View style={{ gap: 8 }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        f.label +
                        ": " +
                        (f.options.find((o) => o.value === values[f.name])
                          ?.label || "Choose")
                      }
                      accessibilityState={{ expanded: openOption === f.name }}
                      style={[s.input, { minHeight: 44 }]}
                      onPress={() => {
                        setOpenOption(openOption === f.name ? null : f.name);
                        setOptionQuery("");
                      }}
                    >
                      <Text>
                        {f.options.find((o) => o.value === values[f.name])
                          ?.label || "Choose…"}
                      </Text>
                    </Pressable>
                    {openOption === f.name && (
                      <ContextSheet
                        title={f.label}
                        onClose={() => setOpenOption(null)}
                      >
                        {f.options.length > 8 && (
                          <TextInput
                            accessibilityLabel={
                              "Search " + f.label + " choices"
                            }
                            placeholder="Search choices…"
                            style={s.input}
                            value={optionQuery}
                            onChangeText={setOptionQuery}
                          />
                        )}
                        <NextList>
                          {f.options
                            .filter(
                              (o) =>
                                !optionQuery ||
                                o.label
                                  .toLowerCase()
                                  .includes(optionQuery.toLowerCase()),
                            )
                            .slice(0, 30)
                            .map((o) => (
                              <NextRow
                                key={o.value}
                                title={o.label}
                                icon={
                                  values[f.name] === o.value
                                    ? "check-circle-2"
                                    : "package"
                                }
                                onPress={() => {
                                  setValues({ ...values, [f.name]: o.value });
                                  setOpenOption(null);
                                  setOptionQuery("");
                                }}
                              />
                            ))}
                        </NextList>
                        {f.options.filter(
                          (o) =>
                            !optionQuery ||
                            o.label
                              .toLowerCase()
                              .includes(optionQuery.toLowerCase()),
                        ).length > 30 && (
                          <Text>
                            Showing 30 choices. Search to narrow the list.
                          </Text>
                        )}
                      </ContextSheet>
                    )}
                  </View>
                ) : f.type === "checkbox" ? (
                  <Switch
                    accessibilityLabel={fieldAccessibilityLabel(
                      f.label,
                      required,
                    )}
                    disabled={!draftReady}
                    value={Boolean(values[f.name])}
                    onValueChange={(v) => setValues({ ...values, [f.name]: v })}
                  />
                ) : (
                  <TextInput
                    accessibilityLabel={fieldAccessibilityLabel(
                      f.label,
                      required,
                    )}
                    style={s.input}
                    multiline={f.type === "textarea"}
                    editable={draftReady}
                    secureTextEntry={f.type === "password"}
                    keyboardType={
                      f.type === "email"
                        ? "email-address"
                        : f.type === "number"
                          ? "numeric"
                          : "default"
                    }
                    autoCapitalize="none"
                    value={String(values[f.name] ?? "")}
                    onChangeText={(v) => setValues({ ...values, [f.name]: v })}
                  />
                )}
              </View>
            );
          })}
      {reviewed && review && (
        <View style={{ gap: 8 }}>
          {review(reviewed)}
          <Pressable
            accessibilityRole="button"
            style={[s.button, { backgroundColor: colors.button }]}
            onPress={() => setReviewed(null)}
          >
            <Text style={[s.buttonText, { color: colors.onButton }]}>
              Back to details
            </Text>
          </Pressable>
        </View>
      )}
      {message ? (
        <Text accessibilityRole="alert" style={s.body}>
          {message}
        </Text>
      ) : null}
      {draftConflict && (
        <Pressable
          style={[s.button, { backgroundColor: colors.button }]}
          onPress={() => {
            setDraftConflict(false);
            setMessage(
              "Draft reviewed against the current booking. Submit only after checking the latest approved scope.",
            );
          }}
        >
          <Text style={[s.buttonText, { color: colors.onButton }]}>
            I have reviewed this draft against the current record
          </Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        style={[
          s.button,
          { backgroundColor: colors.button },
          disabled && { opacity: 0.5 },
        ]}
        disabled={disabled || busy || !draftReady || draftConflict}
        onPress={async () => {
          if (submitting.current || disabled) return;
          submitting.current = true;
          setBusy(true);
          setMessage("");
          try {
            const data = simpleFormValues(action, simpleFields, values);
            for (const f of simpleFields.filter((field) => field.type !== "hidden" && showFormField(action, field, values))) {
              const required = requiredFormField(action, f, values, f.required ?? f.type !== "checkbox");
              const value = data[f.name];
              const empty =
                value === undefined ||
                value === null ||
                (typeof value === "string" && value.trim() === "");
              if (
                required &&
                (empty || (f.type === "checkbox" && !f.booleanDecision && value !== true))
              )
                throw new Error(
                  (f.options
                    ? "Choose "
                    : f.type === "checkbox"
                      ? "Confirm "
                      : "Enter ") +
                    f.label +
                    ".",
                );
              if (
                !empty &&
                f.type === "number" &&
                !Number.isFinite(Number(value))
              )
                throw new Error("Enter a valid number for " + f.label + ".");
            }
            for (const f of fields)
              if (
                f.type === "number" &&
                f.name in data &&
                !(preserveBlankNumbers && data[f.name] === "")
              ) {
                if ((data[f.name] === "" || data[f.name] == null) && !requiredFormField(action, f, values, f.required ?? true)) delete data[f.name];
                else data[f.name] = Number(data[f.name]);
              }
            for (const key of Object.keys(data))
              if (key.startsWith("address.")) {
                data.address ??= {};
                data.address[key.slice(8)] = data[key];
                delete data[key];
              }
            if (review && !reviewed) {
              await prepareReview?.(data);
              if (mounted.current && currentReviewKey.current === reviewKey)
                setReviewed(data);
              return;
            }
            if (reviewed) Object.assign(data, reviewed);
            if (
              [
                "booking.",
                "service.material.",
                "trip.",
                "fleet.",
                "manifest.",
                "dispatch.",
                "doorstep.",
                "bulk.",
                "crm.",
                "invoice.request.",
                "invoice.excess.",
                "invoice.correction.",
                "phone.invite",
                "phone.revoke",
              ].some((p) => action.startsWith(p))
            ) {
              const fingerprint = JSON.stringify(data);
              if (pendingOperation.current?.fingerprint !== fingerprint)
                pendingOperation.current = { fingerprint, key: randomUUID() };
              data.operationKey = pendingOperation.current!.key;
            }
            const r = await api(action, data);
            pendingOperation.current = null;
            if (draftKey) await SecureStore.deleteItemAsync(draftKey);
            if (mounted.current) {
              setMessage(r.message ?? "Saved successfully.");
              onDone?.(r);
              setFormOpen(false);
            }
          } catch (e: any) {
            if (mounted.current) setMessage(e.message);
          } finally {
            submitting.current = false;
            if (mounted.current) setBusy(false);
          }
        }}
      >
        <Text style={[s.buttonText, { color: colors.onButton }]}>
          {busy
            ? review && !reviewed
              ? "Checking…"
              : "Saving…"
            : review
              ? reviewed
                ? (submitLabel ?? "Confirm booking request")
                : (reviewLabel ?? "Review booking")
              : (submitLabel ?? "Continue")}
        </Text>
      </Pressable>
    </View>
  );
  if (focusedAction && !focusedForm)
    return (
      <View style={{ gap: 8 }}>
        <NextRow
          title={title}
          detail="Open a focused form"
          icon="layers"
          onPress={() => setFormOpen(true)}
        />
        {!formOpen && message && (
          <Text accessibilityRole="status">{message}</Text>
        )}
        {formOpen && (
          <ContextSheet title={title} onClose={() => setFormOpen(false)}>
            {form}
          </ContextSheet>
        )}
      </View>
    );
  return form;
}
export default function Workflows({
  api,
  screen,
}: {
  api: API;
  screen: string;
}) {
  const s = useSColours();

  const cache = usePrivateReadCache(),
    cached = cache?.get("workflow:" + screen);
  const [data, setData] = useState<any>(() =>
      cached && Date.now() - cached.at < 30000 ? cached.data : null,
    ),
    [error, setError] = useState(""),
    [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  useEffect(() => {
    let active = true;
    const cached = cache?.get("workflow:" + screen);
    if (!cached || Date.now() - cached.at >= 30000) setData(null);
    setError("");
    const load = async () => {
      if (screen === "notifications") return api("me");
      if (screen === "profile") return api("account.profile");
      if (screen === "credit")
        return {
          wallet: await api("wallet"),
          program: await api("rewards.program"),
          credits: await api("credits"),
        };
      if (screen === "recurring")
        return {
          plans: await api("schedules"),
          authorisations: await api("schedule.authorisations"),
          catalogue: await api("catalogue"),
        };
      if (screen === "plans")
        return {
          plans: await api("schedules"),
          catalogue: await api("catalogue"),
        };
      return {};
    };
    load()
      .then((d) => {
        if (active) {
          cache?.set("workflow:" + screen, { data: d, at: Date.now() });
          setData(d);
        }
      })
      .catch((e) => {
        if (active) {
          cache?.delete("workflow:" + screen);
          setError(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, [screen, version, cache]);
  if (error)
    return (
      <View>
        <Text accessibilityRole="alert" style={s.body}>
          {friendlyMessage(error)}
        </Text>
        <Pressable accessibilityRole="button" style={s.button} onPress={reload}>
          <Text style={s.buttonText}>Retry</Text>
        </Pressable>
      </View>
    );
  if (!data) return <Feedback loading />;
  if (screen === "notifications")
    return (
      <>
        <Text style={s.title}>Your notifications</Text>
        {data.notifications.length ? (
          data.notifications.map((n: any) => (
            <View style={s.card} key={n.id}>
              <Text style={s.heading}>
                {n.title}
                {n.read_at ? "" : " · Unread"}
              </Text>
              <Text style={s.body}>{n.body}</Text>
              <Text style={s.body}>
                {new Date(n.created_at).toLocaleString()}
              </Text>
              {!n.read_at && (
                <NativeForm
                  api={api}
                  action="notifications.read"
                  title="Mark notification read"
                  fields={[
                    { name: "id", label: "", type: "hidden", value: n.id },
                  ]}
                  onDone={reload}
                />
              )}
            </View>
          ))
        ) : (
          <Text style={s.body}>
            You're all caught up. Order updates, reminders and support replies
            will appear here.
          </Text>
        )}
      </>
    );
  if (screen === "recovery")
    return (
      <>
        <Text style={s.title}>Account recovery</Text>
        <NativeForm
          api={api}
          action="account.recover"
          title="Send a password reset link"
          fields={[{ name: "email", label: "Account email", type: "email" }]}
        />
        <Text style={s.body}>
          Open your reset link in EasyGas, or choose “Open an account link” on
          Sign In and paste the link from your email.
        </Text>
      </>
    );
  if (screen === "profile")
    return (
      <>
        <Text style={s.title}>Account & privacy</Text>
        <NativeForm
          api={api}
          action="account.update"
          title="Your profile"
          fields={[{ name: "name", label: "Full name", value: data.user.name }]}
          onDone={reload}
        />
        <Text style={s.body}>
          {data.user.email} · {data.user.verified ? "Verified" : "Unverified"}
        </Text>
        {!data.user.verified && (
          <>
            <NativeForm
              api={api}
              action="account.verification.send"
              title="Send verification email"
              fields={[]}
            />
            <NativeForm
              api={api}
              action="account.verify"
              title="Verify email token"
              fields={[{ name: "token", label: "Secure email token" }]}
              onDone={reload}
            />
          </>
        )}
        <NativeForm
          api={api}
          action="account.password"
          title="Change password and sign out"
          fields={[
            {
              name: "currentPassword",
              label: "Current password",
              type: "password",
            },
            {
              name: "newPassword",
              label: `New password (${PASSWORD_MIN_LENGTH}+ characters)`,
              type: "password",
            },
          ]}
        />
        <Text style={s.heading}>Saved addresses</Text>
        {data.addresses.map((a: any) => (
          <View style={s.card} key={a.id}>
            <Text>
              {a.label} · {a.street}, {a.zone}{" "}
              {a.location_available ? "" : " · Location unavailable"}{" "}
              {a.is_default ? " · Default" : ""}
            </Text>
            <NativeForm
              api={api}
              action="address.default"
              title="Use as default address"
              fields={[
                { name: "id", type: "hidden", label: "Address", value: a.id },
              ]}
              onDone={reload}
            />
            <NativeForm
              api={api}
              action="address.save"
              title="Edit address"
              fields={[
                { name: "id", type: "hidden", label: "Address", value: a.id },
                { name: "label", label: "Label", value: a.label },
                { name: "street", label: "Street", value: a.street },
                {
                  name: "locationId",
                  label: "Delivery location",
                  value: a.location_id,
                  options: data.deliveryLocations.map((l: any) => ({
                    value: l.id,
                    label: l.name,
                  })),
                },
                { name: "phone", label: "Recipient phone", value: a.phone },
                {
                  name: "building",
                  required: false,
                  label: "House / building number",
                  value: a.details?.building,
                },
              ]}
              onDone={reload}
            />
            <NativeForm
              api={api}
              action="address.archive"
              title="Remove this address"
              fields={[
                {
                  name: "id",
                  type: "hidden",
                  label: "Address ID",
                  value: a.id,
                },
              ]}
              onDone={reload}
            />
          </View>
        ))}
        <NativeForm
          api={api}
          action="address.save"
          title="Add address"
          fields={[
            { name: "label", label: "Label" },
            { name: "street", label: "Street address" },
            {
              name: "locationId",
              label: "Delivery location",
              options: data.deliveryLocations.map((l: any) => ({
                value: l.id,
                label: l.name,
              })),
            },
            {
              name: "building",
              required: false,
              label: "Building / house number",
            },
            { name: "landmark", required: false, label: "Estate / landmark" },
            {
              name: "directions",
              required: false,
              label: "Additional directions",
            },
            {
              name: "isDefault",
              label: "Default delivery address",
              type: "checkbox",
            },
            { name: "phone", label: "Mobile number" },
          ]}
          onDone={reload}
        />
        <NativeForm
          api={api}
          action="preferences.save"
          title="Communication preferences"
          fields={[
            {
              name: "marketing",
              label: "Marketing messages",
              type: "checkbox",
              value: data.preferences.marketing,
            },
            {
              name: "refillReminders",
              label: "Refill reminders",
              type: "checkbox",
              value: data.preferences.refill_reminders,
            },
            {
              name: "serviceReminders",
              label: "Service follow-up reminders",
              type: "checkbox",
              value: data.preferences.service_reminders ?? true,
            },
            {
              name: "quietStart",
              label: "Quiet start hour (0–23, Lagos)",
              type: "number",
              value: data.preferences.quiet_start,
            },
            {
              name: "quietEnd",
              label: "Quiet end hour (0–23, Lagos)",
              type: "number",
              value: data.preferences.quiet_end,
            },
          ]}
          onDone={reload}
        />
        {data.sessions.map((session: any) => (
          <NativeForm
            key={session.id}
            api={api}
            action="account.session.revoke"
            title={
              session.current
                ? "Sign out this session"
                : "Revoke another session"
            }
            fields={[
              {
                name: "id",
                type: "hidden",
                label: "Session reference",
                value: session.id,
              },
            ]}
            onDone={reload}
          />
        ))}
        <NativeForm
          api={api}
          action="reauth"
          title="Verify password for privacy request"
          fields={[{ name: "password", label: "Password", type: "password" }]}
        />
        <NativeForm
          api={api}
          action="privacy.request"
          title="Privacy request"
          fields={[
            {
              name: "kind",
              label: "Request type",
              value: "export",
              options: [
                { value: "export", label: "Export my data" },
                { value: "deletion", label: "Review account deletion" },
              ],
            },
            { name: "reason", label: "Reason and details" },
          ]}
          onDone={reload}
        />
      </>
    );
  if (screen === "recurring")
    return (
      <>
        <Text style={s.title}>Recurring COD orders</Text>
        <Text style={s.body}>
          Authorise a refill plan within your maximum total. No electronic debit
          is authorised. Pausing or revoking prevents future generation.
        </Text>
        <NativeForm
          api={api}
          action="reauth"
          title="Verify your identity"
          fields={[{ name: "password", label: "Password", type: "password" }]}
        />
        <NativeForm
          api={api}
          action="schedule.authorise"
          title="Authorise a plan"
          fields={[
            {
              name: "scheduleId",
              label: "Active plan",
              options: data.plans
                .filter(
                  (p: any) =>
                    p.status === "active" &&
                    !data.authorisations.some(
                      (a: any) => a.schedule_id === p.id,
                    ),
                )
                .map((p: any) => ({
                  value: p.id,
                  label: `${p.product_name} · every ${p.interval_days} days`,
                })),
            },
            { name: "address.name", label: "Recipient name" },
            { name: "address.phone", label: "Nigerian mobile number" },
            { name: "address.street", label: "Street address" },
            {
              name: "address.zone",
              label: "Delivery area",
              options: data.catalogue.zones.map((z: string) => ({
                value: z,
                label: z,
              })),
            },
            {
              name: "window",
              label: "Delivery window",
              options: data.catalogue.windows.map((w: string) => ({
                value: w,
                label: w,
              })),
            },
            { name: "quantity", label: "Quantity", type: "number", value: 1 },
            {
              name: "maximumTotalKobo",
              label: "Maximum total including delivery (kobo)",
              type: "number",
            },
            {
              name: "consent",
              required: true,
              label:
                "I authorise recurring cash-on-delivery orders within this maximum total and can revoke authorisation.",
              type: "checkbox",
            },
          ]}
          onDone={reload}
        />
        {data.authorisations.map((a: any) => (
          <View style={s.card} key={a.id}>
            <Text style={s.heading}>
              {a.product_id} · {a.active ? "Authorised" : "Revoked"}
            </Text>
            <Text style={s.body}>
              Maximum ₦{Number(a.maximum_total_kobo) / 100} per order
            </Text>
            {a.active && (
              <NativeForm
                api={api}
                action="schedule.revoke"
                title="Revoke future generation"
                fields={[
                  { name: "id", label: "", type: "hidden", value: a.id },
                ]}
                onDone={reload}
              />
            )}
            <NativeForm
              api={api}
              action="schedule.reschedule"
              title="Choose a new date"
              fields={[
                { name: "id", label: "", type: "hidden", value: a.schedule_id },
                { name: "nextDate", label: "Future date (YYYY-MM-DD)" },
              ]}
              onDone={reload}
            />
          </View>
        ))}
      </>
    );
  if (screen === "plans")
    return (
      <>
        <CustomerTitle>Refill Plan</CustomerTitle>
        <Text style={s.body}>
          Plans remind you to order; they never charge or dispatch
          automatically.
        </Text>
        {data.plans.length === 0 && (
          <CustomerCard>
            <CustomerCopy>
              No active refill plan. Create a reminder below; no payment or
              dispatch is automatic.
            </CustomerCopy>
          </CustomerCard>
        )}
        {data.plans.map((plan: any) => (
          <CustomerCard key={plan.id} accent>
            <CustomerTitle>
              {plan.status === "active" ? "Active Plan" : plan.status}
            </CustomerTitle>
            <CustomerCopy>
              {plan.product_name} · Every {plan.interval_days} days
            </CustomerCopy>
            <CustomerCopy>
              Next reminder: {String(plan.next_date).slice(0, 10)}
            </CustomerCopy>
          </CustomerCard>
        ))}
        <NativeForm
          api={api}
          action="schedule.create"
          title="Create refill plan"
          fields={[
            {
              name: "productId",
              label: "Refill size",
              value: "refill-6",
              options: data.catalogue.products
                .filter((p: any) => p.category === "Gas refills" && p.published)
                .map((p: any) => ({ value: p.id, label: p.name })),
            },
            {
              name: "intervalDays",
              label: "Interval: 7, 14, 28 or 42 days",
              type: "number",
              value: 28,
            },
            { name: "nextDate", label: "Next date (YYYY-MM-DD)" },
          ]}
          onDone={reload}
        />
        {data.plans.map((p: any) => (
          <NativeForm
            key={p.id}
            api={api}
            action="schedule.update"
            title={`${p.product_name} · ${p.status}`}
            fields={[
              {
                name: "id",
                type: "hidden",
                label: "Plan reference",
                value: p.id,
              },
              {
                name: "status",
                label: "Plan status",
                value: p.status === "active" ? "paused" : "active",
                options: [
                  { value: "active", label: "Active" },
                  { value: "paused", label: "Paused" },
                  { value: "cancelled", label: "Cancelled" },
                ],
              },
            ]}
            onDone={reload}
          />
        ))}
      </>
    );
  return (
    <>
      <Text style={s.title}>Purchase credit & rewards</Text>
      <View style={s.card}>
        <Text style={s.heading}>
          ₦{(Number(data.wallet.balanceKobo) / 100).toLocaleString()} ·{" "}
          {data.wallet.points} points
        </Text>
        <Text style={s.body}>
          {data.program.enabled ? "Rewards enabled" : "Rewards disabled"} ·{" "}
          {data.program.walletEnabled
            ? "Wallet spending enabled"
            : "Wallet spending disabled"}
        </Text>
      </View>
      <Text style={s.body}>
        Points are separate from purchase credit. Point-to-wallet conversion is
        closed. Checkout discounts require an approved policy.
      </Text>
      {data.credits.map((c: any) => (
        <Text style={s.body} key={c.id}>
          {c.kind} · ₦{Number(c.amount_kobo) / 100} · {c.status}
        </Text>
      ))}
      <Text style={s.body}>
        Available funding methods and refund progress are shown in Wallet &
        Credit. Financial changes require server confirmation.
      </Text>
    </>
  );
}
function useMobileSupport(api: API, action: string | null, revision: number) {
  const latestApi = useRef(api);
  latestApi.current = api;
  const [snapshot, setSnapshot] = useState<{
    action: string;
    data?: any;
    error?: string;
  }>();
  useEffect(() => {
    if (!action) return;
    let active = true;
    let busy = false;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      if (
        !active ||
        busy ||
        (AppState.currentState && AppState.currentState !== "active")
      )
        return;
      clearTimeout(timer);
      busy = true;
      try {
        const data = await latestApi.current(action!);
        if (active) setSnapshot({ action: action!, data });
      } catch (e) {
        if (active)
          setSnapshot((prior) => ({
            action: action!,
            data:
              prior?.action === action &&
              ![401, 403, 404].includes((e as { status?: number }).status ?? 0)
                ? prior?.data
                : undefined,
            error: (e as Error).message,
          }));
      } finally {
        busy = false;
        if (active) timer = setTimeout(load, SUPPORT_REFRESH_MS);
      }
    }
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void load();
    });
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
      listener.remove();
    };
  }, [action, revision]);
  return snapshot?.action === action
    ? snapshot
    : { data: undefined, error: undefined };
}
export function MobileSupportInbox({
  api,
  imageSource,
}: {
  api: API;
  imageSource: (id: string) => ImageURISource;
}) {
  const s = useSColours();

  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"new" | "reply" | "image" | null>(null);
  const [feedback, setFeedback] = useState("");
  const [page, setPage] = useState(1);
  const [messagePage, setMessagePage] = useState<number | "latest">("latest");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const [operationId, setOperationId] = useState("");
  const list = useMobileSupport(
    api,
    selected
      ? null
      : `support.list?view=paged&page=${page}&search=${encodeURIComponent(query)}`,
    revision,
  );
  const detail = useMobileSupport(
    api,
    selected ? `support.detail?id=${selected}&page=${messagePage}` : null,
    revision,
  );
  const ticket = detail.data;
  const current = selected ? detail : list;
  const reload = () => setRevision((v) => v + 1);
  const open = (id: string) => {
    setMessagePage("latest");
    setSelected(id);
  };
  const action = (label: string, onPress: () => void, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={[s.button, { minHeight: 44, opacity: disabled ? 0.55 : 1 }]}
      onPress={onPress}
    >
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
  const pagination = (
    current: number,
    pages: number,
    change: (p: number) => void,
  ) =>
    pages > 1 && (
      <View>
        <Text>
          Page {current} of {pages}
        </Text>
        {action("Previous page", () => change(current - 1), current === 1)}
        {action("Next page", () => change(current + 1), current === pages)}
      </View>
    );
  return (
    <>
      <Text accessibilityRole="header" style={s.title}>
        {ticket?.subject ?? "Support conversations"}
      </Text>
      {feedback ? (
        <Text accessibilityLiveRegion="polite">{feedback}</Text>
      ) : null}
      {current.error ? (
        <>
          <Text accessibilityRole="alert">
            {current.data
              ? "Updates paused. Showing the last successful refresh."
              : current.error}
          </Text>
          {action("Retry", reload)}
        </>
      ) : null}
      {current.data && <Text>Auto-refreshes every 15 seconds</Text>}
      {selected && action("Back to requests", () => setSelected(null))}
      {selected ? (
        ticket ? (
          <>
            <Text>{ticket.status.replaceAll("_", " ")}</Text>
            <Text style={s.body}>{ticket.message}</Text>
            {ticket.messages.map((m: any) => (
              <View key={m.id} style={s.message}>
                <Text>{m.author}</Text>
                <Text style={s.body}>{m.body}</Text>
              </View>
            ))}
            {pagination(ticket.messagePage, ticket.messagePages, (p) =>
              setMessagePage(p === ticket.messagePages ? "latest" : p),
            )}
            {ticket.attachments.map((attachment: any) => (
              <View key={attachment.id} style={s.card}>
                <Image
                  source={imageSource(attachment.id)}
                  accessibilityLabel={attachment.alt}
                  resizeMode="contain"
                  style={{ width: "100%", height: 160 }}
                />
                <Text>{attachment.alt}</Text>
              </View>
            ))}
            {ticket.status !== "closed" && (
              <>
                {action("Reply", () => {
                  setOperationId(randomUUID());
                  setSheet("reply");
                })}
                {action("Attach image", () => setSheet("image"))}
              </>
            )}
          </>
        ) : (
          !detail.error && <Feedback loading />
        )
      ) : (
        <>
          <TextInput
            accessibilityLabel="Search support requests"
            placeholder="Search by subject or request ID"
            maxLength={100}
            value={search}
            onChangeText={setSearch}
            style={s.input}
          />
          {action("Search", () => {
            setQuery(search);
            setPage(1);
          })}
          {action("New request", () => setSheet("new"))}
          {!list.data && !list.error && <Feedback loading />}
          {list.data?.rows.length === 0 && (
            <CustomerCard>
              <CustomerTitle>
                {query ? "No matching requests" : "No support requests yet"}
              </CustomerTitle>
              <CustomerCopy>
                {query
                  ? "Try another subject or request ID."
                  : "Your conversations will appear here."}
              </CustomerCopy>
            </CustomerCard>
          )}
          {list.data?.rows.map((row: any) => (
            <Pressable
              key={row.id}
              accessibilityRole="button"
              style={s.card}
              onPress={() => open(row.id)}
            >
              <Text style={s.heading}>{row.subject}</Text>
              <Text>{row.status.replaceAll("_", " ")}</Text>
            </Pressable>
          ))}
          {list.data && pagination(list.data.page, list.data.pages, setPage)}
        </>
      )}
      {sheet && (sheet === "new" || ticket) && (
        <ContextSheet
          title={
            sheet === "new"
              ? "New support request"
              : sheet === "image"
                ? "Attach image"
                : "Reply to request"
          }
          onClose={() => setSheet(null)}
        >
          {sheet === "image" ? (
            <MobileSupportAttachment
              api={api}
              requestId={ticket.id}
              done={() => {
                setFeedback("Image attached.");
                setSheet(null);
                reload();
              }}
            />
          ) : (
            <NativeForm
              api={api}
              action={sheet === "new" ? "support.create" : "support.reply"}
              title={sheet === "new" ? "Request details" : "Message"}
              fields={
                sheet === "new"
                  ? [
                      { name: "subject", label: "Subject" },
                      {
                        name: "message",
                        label: "How can we help?",
                        type: "textarea",
                      },
                    ]
                  : [
                      {
                        name: "id",
                        label: "",
                        type: "hidden",
                        value: ticket.id,
                      },
                      {
                        name: "operationId",
                        label: "",
                        type: "hidden",
                        value: operationId,
                      },
                      { name: "body", label: "Message", type: "textarea" },
                    ]
              }
              onDone={(result) => {
                if (sheet === "new" && result?.id) open(result.id);
                else setMessagePage("latest");
                setFeedback(
                  sheet === "new" ? "Request created." : "Reply sent.",
                );
                setSheet(null);
                reload();
              }}
            />
          )}
        </ContextSheet>
      )}
    </>
  );
}
function MobileSupportAttachment({
  api,
  requestId,
  done,
}: {
  api: API;
  requestId: string;
  done: () => void;
}) {
  const s = useSColours();

  const [file, setFile] = useState<ImagePicker.ImagePickerAsset>();
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function choose() {
    setError("");
    try {
      const selected = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
      });
      if (selected.canceled) return;
      const image = selected.assets[0];
      if (
        (image.fileSize ?? 0) > 3 * 1024 * 1024 ||
        !["image/png", "image/jpeg", "image/webp"].includes(
          image.mimeType ?? "image/jpeg",
        )
      )
        throw new Error("Choose a PNG, JPEG or WebP image under 3 MB.");
      setFile(image);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function upload() {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("requestId", requestId);
      form.append("alt", alt.trim());
      form.append(
        "image",
        file.file ??
          ({
            uri: file.uri,
            name: file.fileName ?? "support-image.jpg",
            type: file.mimeType ?? "image/jpeg",
          } as any),
      );
      await api("media", form);
      done();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <View>
      <Text>PNG, JPEG or WebP, up to 3 MB.</Text>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        style={s.button}
        onPress={() => void choose()}
      >
        <Text style={s.buttonText}>
          {file ? "Choose a different image" : "Choose image"}
        </Text>
      </Pressable>
      {file && (
        <Image
          source={{ uri: file.uri }}
          accessibilityLabel="Selected image preview"
          resizeMode="contain"
          style={{ width: "100%", height: 160 }}
        />
      )}
      <TextInput
        accessibilityLabel="Image description"
        placeholder="Describe the image"
        maxLength={250}
        value={alt}
        onChangeText={setAlt}
        style={s.input}
      />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={!file || alt.trim().length < 3 || busy}
        style={s.button}
        onPress={() => void upload()}
      >
        <Text style={s.buttonText}>{busy ? "Uploading…" : "Attach image"}</Text>
      </Pressable>
    </View>
  );
}

const useSColours = () => { const palette = useTheme().colors; return StyleSheet.create({
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: palette.link,
    marginVertical: 15,
  },
  heading: {
    fontSize: 15,
    fontWeight: "700",
    color: palette.link,
    marginBottom: 10,
  },
  card: {
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 22,
    marginVertical: 10,
  },
  body: { fontSize: 15, lineHeight: 24, color: palette.textSecondary, marginVertical: 8 },
  label: { fontSize: 15, color: palette.foreground, marginTop: 9, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    minHeight: 52,
  },
  button: {
    backgroundColor: palette.actionPrimary,
    padding: 15,
    borderRadius: 16,
    minHeight: 50,
    alignItems: "center",
    marginTop: 15,
  },
  buttonText: { color: palette.onPrimary, fontWeight: "700" },
  message: {
    backgroundColor: palette.surface,
    padding: 12,
    borderRadius: 10,
    marginVertical: 7,
  },
}); };
