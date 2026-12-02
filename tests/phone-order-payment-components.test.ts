import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-phone-ui-"));
after(() => fs.rm(temp, { recursive: true, force: true }));
await fs.writeFile(
  path.join(temp, "ui.tsx"),
  `import React from 'react';export const api=(...a)=>globalThis.phoneUIApi(...a);export const money=n=>'NGN'+n/100;export const Notice=({message})=><p role="status">{message}</p>;`,
);
await build({
  stdin: {
    contents: `export {default as Customer} from './apps/web/components/phone-order-payment';export {default as Staff} from './apps/web/components/phone-order-payment-actions';`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outfile: path.join(temp, "test.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  loader: { ".css": "empty" },
  plugins: [
    {
      name: "transport",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^\.\/ui$/ }, () => ({
          path: path.join(temp, "ui.tsx"),
        }));
      },
    },
  ],
});
const { Customer, Staff } = req(path.join(temp, "test.cjs"));
const text = (t: any) => JSON.stringify(t.toJSON());
test("PPAY-CUSTOMER-UI: actual first-time form clears URL secret, confirms basic/address details before payment and sends only a scoped key and exact fee acceptance", async () => {
  const saved = {
    fetch: globalThis.fetch,
    location: (globalThis as any).location,
    history: (globalThis as any).history,
    FormData: globalThis.FormData,
  };
  const calls: any[] = [],
    navigations: string[] = [];
  let tree: any;
  const lid = "11111111-1111-4111-8111-111111111111",
    token = "a".repeat(64),
    profile = {
      name: "Synthetic caller",
      email: "",
      phone: "08021111118",
      street: "12 Synthetic House Street",
      deliveryPin:{latitude:6.45,longitude:3.46,confirmed:true,addressKey:"12 synthetic house street|lekki"},
      zone: "Lekki",
    };
  let confirmed = false;
  (globalThis as any).location = {
    hash: "#" + lid + ":" + token,
    search: "",
    pathname: "/phone-order",
    assign: (u: string) => navigations.push(u),
  };
  (globalThis as any).window = { location: (globalThis as any).location };
  (globalThis as any).history = {
    replaceState: (_: any, __: any, url: string) => {
      assert(!url.includes(token));
      (globalThis as any).location.hash = "";
    },
  };
  globalThis.fetch = async (url: any, init: any) => {
    const b = JSON.parse(init.body);
    calls.push({ url, b });
    const op = String(url).split("/").pop();
    const d =
      op === "view"
        ? {
            linkId: lid,
            orderId: "order",
            reference: "EG-PHONE",
            status: "placed",
            paymentStatus: "unpaid",
            totalKobo: 100000,
            deliveryKobo: 0,
            firstTime: true,
            profileConfirmed: confirmed,
            profile,
            gas: [],
            configuration: { available: true },
          }
        : op === "profile"
          ? ((confirmed = true),
            {
              linkId: lid,
              orderId: "order",
              reference: "EG-PHONE",
              paymentStatus: "unpaid",
              totalKobo: 100000,
              deliveryKobo: 0,
              firstTime: true,
              profileConfirmed: true,
              profile: { ...profile, email: "customer@example.test" },
              gas: [],
              configuration: { available: true },
            })
          : op === "configuration"
            ? { available: true }
            : op === "quote"
              ? {
                  id: "intent",
                  status: "quoted",
                  quote: {
                    baseKobo: 100000,
                    customerFeeKobo: 2000,
                    grossKobo: 102000,
                    gatewayPolicyVersion: 1,
                  },
                }
              : { checkoutUrl: "https://checkout.paystack.com/synthetic" };
    return { ok: true, json: async () => d } as any;
  };
  try {
    await act(async () => {
      tree = create(React.createElement(Customer));
    });
    assert.match(text(tree), /Complete your basic profile/);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].b.token, token);
    assert.doesNotMatch(text(tree), new RegExp(token));
    assert(!text(tree).includes("Review payment and processing charge"));
    (globalThis as any).FormData = class {
      get(k: string) {
        return (
          {
            name: profile.name,
            email: "customer@example.test",
            phone: profile.phone,
            street: profile.street,
            confirmed: "on",
          } as any
        )[k];
      }
    };
    await act(async () =>
      tree.root
        .findByType("form")
        .props.onSubmit({ preventDefault() {}, currentTarget: {} }),
    );
    assert.match(text(tree), /Review payment and processing charge/);
    const button = (label: string) =>
      tree.root
        .findAllByType("button")
        .find((b: any) => b.children.join("") === label);
    await act(async () =>
      button("Review payment and processing charge").props.onClick(),
    );
    const quote = calls.find((c) => c.url.endsWith("/quote"));
    assert.deepEqual(Object.keys(quote.b).sort(), ["linkId", "requestKey"]);
    assert(!calls.slice(1).some((c) => c.b.token));
    const consent = tree.root
      .findAllByType("input")
      .find((i: any) => i.props.type === "checkbox");
    await act(async () =>
      consent.props.onChange({ target: { checked: true } }),
    );
    await act(async () =>
      button("Continue to Paystack sandbox").props.onClick(),
    );
    assert.deepEqual(navigations, ["https://checkout.paystack.com/synthetic"]);
    assert.equal(calls.at(-1).b.acceptedGrossKobo, 102000);
  } finally {
    await act(async () => tree?.unmount());
    globalThis.fetch = saved.fetch;
    (globalThis as any).location = saved.location;
    (globalThis as any).history = saved.history;
    globalThis.FormData = saved.FormData;
    delete (globalThis as any).window;
  }
});
test("PPAY-STAFF-UI: staff exposes link/email/WhatsApp actions and does not claim a disabled-provider queue was sent", async () => {
  const calls: any[] = [];
  let savedActions = 0;
  let tree: any;
  const saved = globalThis.FormData;
  (globalThis as any).phoneUIApi = async (action: string, body: any) => {
    calls.push({ action, body });
    return {
      url: "https://example.test/phone-order#private",
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      message:
        "Link queued, but this messaging provider is disabled. It has not been sent.",
    };
  };
  try {
    await act(async () => {
      tree = create(
        React.createElement(Staff, {
          orderId: "order",
          onSaved: () => {
            savedActions++;
          },
        }),
      );
    });
    await act(async () => tree.root.findByType("button").props.onClick());
    assert.match(text(tree), /Private customer payment link/);
    assert.deepEqual(
      tree.root.findAllByType("option").map((o: any) => o.props.value),
      ["email", "whatsapp"],
    );
    (globalThis as any).FormData = class {
      get(k: string) {
        return k === "channel" ? "email" : "on";
      }
    };
    await act(async () =>
      tree.root
        .findByType("form")
        .props.onSubmit({ preventDefault() {}, currentTarget: {} }),
    );
    assert.equal(calls[1].action, "order.phone.payment.send");
    assert.equal(calls[1].body.consent, true);
    assert.match(text(tree), /not been sent/);
    assert(
      savedActions >= 2,
      "Successful link creation/send clears the parent modal dirty state",
    );
  } finally {
    globalThis.FormData = saved;
    await act(async () => tree?.unmount());
    delete (globalThis as any).phoneUIApi;
  }
});
