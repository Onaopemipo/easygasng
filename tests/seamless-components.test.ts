import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { customerOrderStage } from "../packages/business-rules/src/customer-orders";
import { deliveryAddressKey } from "../packages/business-rules/src/delivery-pin";
import { phonePaymentShareLinks } from "../packages/business-rules/src/phone-payment-share";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(
  path.join(os.tmpdir(), "easygas-seam-components-"),
);
after(() => fs.rm(dir, { force: true, recursive: true }));
const host = path.join(dir, "host.tsx");
await fs.writeFile(
  host,
  `import React from 'react';export const View=({children,...p})=><section {...p}>{children}</section>;export const Text=({children,...p})=><p {...p}>{children}</p>;export const Copy=Text;export const Card=View;export const ActionLoadingIndicator=View;export const api=async()=>globalThis.seamProfile;export const Title=Text;export const Feedback=Text;export const NativeForm=p=><form {...p}/>;export const FieldCaption=Text;export const TextInput=p=><input {...p}/>;export const Switch=p=><input type="checkbox" {...p}/>;export const Button=({label,...p})=><button {...p}>{label}</button>;export const randomUUID=()=>globalThis.crypto.randomUUID();export const Platform={OS:'android'};export const useTheme=()=>({colors:{text:'#123e30',surface:'#fff',border:'#ddd'}});export const Accuracy={High:6};export const requestForegroundPermissionsAsync=async()=>globalThis.seamPermission;export const getCurrentPositionAsync=async()=>globalThis.seamPosition;`,
);
const leaflet = path.join(dir, "leaflet.ts");
await fs.writeFile(
  leaflet,
  `export const map=()=>({setView(){return this},getZoom(){return 17},on(event,fn){globalThis.seamMapClick=fn;return this},remove(){}});export const tileLayer=()=>({on(event,fn){globalThis.seamTileError=fn;return this},addTo(){return this}});export const circleMarker=()=>({addTo(){return this},remove(){}});`,
);
async function component(file: string, name: string) {
  await build({
    entryPoints: [file],
    outfile: path.join(dir, name + ".cjs"),
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    loader: { ".css": "empty" },
    plugins: [
      {
        name: "test-host",
        setup(b) {
          b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
            path: req.resolve(a.path),
            external: true,
          }));
          b.onResolve(
            {
              filter:
                /^(react-native|expo-location|expo-crypto|\.\/(CustomerUI|theme|typography|Workflows|ui|easygas-loader))$/,
            },
            () => ({ path: host }),
          );
          b.onResolve({ filter: /^react-native-maps$/ }, () => ({
            path: "react-native-maps",
            external: true,
          }));
          b.onResolve({ filter: /^leaflet$/ }, () => ({ path: leaflet }));
        },
      },
    ],
  });
  return req(path.join(dir, name + ".cjs")).default;
}
const checkoutEntry=path.join(dir,'checkout.tsx');
await fs.writeFile(checkoutEntry,`export {CheckoutDeliveryFields as default} from '${path.resolve('apps/web/components/checkout-delivery-fields.tsx')}';`);
const CheckoutFields=await component(checkoutEntry,'checkout-fields');
const NativePin = await component(
    "apps/mobile/DeliveryPinPicker.tsx",
    "native-pin",
  ),
  WebPin = await component(
    "apps/web/components/delivery-pin-picker.tsx",
    "web-pin",
  ),
  Departure = await component("apps/mobile/DriverDeparture.tsx", "departure"),
  NativeSupply = await component("apps/mobile/BulkLPG.tsx", "supply-native");
const street = "12 Synthetic Street",
  zone = "Lekki";
const findButton = (tree: any, text: string) =>
  tree.root
    .findAllByType("button")
    .find((n: any) => n.children.join("") === text);
test("SEAM-NATIVE-PIN: permission denial, manual fallback, explicit confirmation, address invalidation and saved pin reuse use the real native component", async () => {
  (globalThis as any).seamPermission = { granted: false };
  let tree: any,
    changes: any[] = [];
  const props = { street, zone, onChange: (p: any) => changes.push(p) };
  await act(async () => {
    tree = create(React.createElement(NativePin, props));
  });
  const check = () =>
    tree.root
      .findAllByType("input")
      .find((n: any) => n.props.type === "checkbox");
  assert.equal(check().props.disabled, true);
  await act(async () =>
    findButton(tree, "Use my current location").props.onPress(),
  );
  assert.match(JSON.stringify(tree.toJSON()), /not granted/);
  await act(async () =>
    findButton(tree, "Paste a map link or coordinates").props.onPress(),
  );
  await act(async () =>
    tree.root
      .findAllByType("input")
      .find((n: any) => n.props.onChangeText)
      .props.onChangeText("6.45,3.46"),
  );
  await act(async () => findButton(tree, "Use this location").props.onPress());
  assert.equal(changes.at(-1), undefined);
  assert.equal(check().props.disabled, false);
  await act(async () => check().props.onValueChange(true));
  const pin = changes.at(-1);
  assert.deepEqual(pin, {
    latitude: 6.45,
    longitude: 3.46,
    confirmed: true,
    addressKey: deliveryAddressKey(street, zone),
  });
  await act(async () =>
    tree.update(React.createElement(NativePin, { ...props, value: pin })),
  );
  assert.equal(check().props.value, true);
  await act(async () =>
    tree.update(
      React.createElement(NativePin, {
        ...props,
        street: "Another Street",
        value: pin,
      }),
    ),
  );
  assert.equal(check().props.value, false);
  assert.equal(check().props.disabled, true);
  await act(async () => tree.unmount());
});
test("SEAM-WEB-PIN: real web map requires explicit confirmation, offers denied-location fallback, invalidates a changed address and reports tile failure", async () => {
  let tree: any,
    changes: any[] = [];
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      geolocation: { getCurrentPosition: (_: any, fail: any) => fail() },
    },
  });
  const props = { street, zone, onChange: (p: any) => changes.push(p) };
  await act(async () => {
    tree = create(React.createElement(WebPin, props), {
      createNodeMock: () => ({}),
    });
  });
  const check = () =>
    tree.root
      .findAllByType("input")
      .find((n: any) => n.props.type === "checkbox");
  assert.equal(check().props.disabled, true);
  await act(async () =>
    findButton(tree, "Use my current location").props.onClick(),
  );
  assert.match(JSON.stringify(tree.toJSON()), /permission is unavailable/);
  await act(async () =>
    tree.root
      .findAllByType("input")
      .find((n: any) => n.props.placeholder === "6.45, 3.46")
      .props.onChange({
        target: { value: "https://www.google.com/maps?q=6.45,3.46" },
      }),
  );
  await act(async () => findButton(tree, "Use this location").props.onClick());
  assert.equal(check().props.checked, false);
  await act(async () => check().props.onChange({ target: { checked: true } }));
  const pin = changes.at(-1);
  assert.equal(pin.confirmed, true);
  await act(async () =>
    tree.update(React.createElement(WebPin, { ...props, value: pin })),
  );
  assert.equal(check().props.checked, true);
  await act(async () => (globalThis as any).seamTileError());
  assert.match(JSON.stringify(tree.toJSON()), /map could not load/);
  await act(async () =>
    tree.update(
      React.createElement(WebPin, {
        ...props,
        street: "Another Street",
        value: pin,
      }),
    ),
  );
  assert.equal(check().props.disabled, true);
  assert.equal(check().props.checked, false);
  await act(async () => tree.unmount());
});
test("SEAM-DEPART-UI: actual native Start delivery requires explicit load check, preserves the exact current manifest and coalesces repeat presses", async () => {
  let tree: any,
    calls: any[] = [],
    release: any;
  const order = {
    id: "synthetic",
    tracking_version: 8,
    manifest: { gas: [{ id: "line", grams: "6000" }], items: [], serials: [] },
  };
  const props = {
    order,
    disabled: false,
    onStart: (p: any) => {
      calls.push(p);
      return new Promise<void>((r) => (release = r));
    },
  };
  await act(async () => {
    tree = create(React.createElement(Departure, props));
  });
  const button = () => findButton(tree, "Start delivery");
  assert.equal(button().props.disabled, true);
  await act(async () => button().props.onPress());
  assert.equal(calls.length, 0);
  await act(async () =>
    tree.root.findByType("input").props.onValueChange(true),
  );
  let pending: any;
  await act(async () => {
    pending = button().props.onPress();
    await button().props.onPress();
  });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], {
    orderId: order.id,
    version: 8,
    manifest: order.manifest,
    loadConfirmed: true,
  });
  release();
  await pending;
  await act(async () =>
    tree.update(React.createElement(Departure, { ...props, disabled: true })),
  );
  assert.equal(button().props.disabled, true);
  await act(async () => tree.unmount());
});
test("SEAM-PRESENTATION: payment-first stages and recipient-specific share drafts never claim an unpaid phone order is confirmed", () => {
  assert.equal(
    customerOrderStage({
      status: "placed",
      payment_method: "card",
      payment_status: "unpaid",
    }),
    "Payment pending",
  );
  assert.equal(
    customerOrderStage({
      status: "assigned",
      order_source: "PHONE_ASSISTED",
      payment_method: "cash_on_delivery",
      payment_status: "unpaid",
    }),
    "Payment pending",
  );
  assert.equal(
    customerOrderStage({ status: "accepted", payment_status: "verified" }),
    "Confirmed",
  );
  assert.equal(
    customerOrderStage({
      status: "out_for_delivery",
      payment_status: "verified",
    }),
    "Driver on the way",
  );
  const links = phonePaymentShareLinks({
    url: "https://example.test/phone-order#private:secret",
    recipient: { phone: "08012345678", email: "synthetic@example.test" },
  });
  assert.match(links.whatsapp!, /^https:\/\/wa.me\/2348012345678\?/);
  assert.match(links.email!, /^mailto:synthetic%40example.test\?/);
  assert(
    !phonePaymentShareLinks({
      url: "https://example.test",
      recipient: { phone: "bad", email: "a\r\nb@example.test" },
    }).email,
  );
});

test("SEAM-SUPPLY-UI: actual native dispensing keeps observed meter, mandatory physical attestation and operation identity without routine prose", async () => {
  const calls: any[] = [];
  const api = async (a: string, d: any) => {
    if (a === "bulk.summary")
      return {
        enabled: true,
        loads: [
          {
            id: "load",
            version: 2,
            state: "active",
            meter_reading_grams: 100000,
            allocations: [
              {
                order_id: "order",
                reference: "EG-QA",
                state: "allocated",
                grams: 6000,
              },
            ],
          },
        ],
      };
    calls.push({ a, d });
    return { ok: true };
  };
  let tree: any;
  await act(async () => {
    tree = create(React.createElement(NativeSupply, { api, orderId: "order", order:{id:"order",legacy_lpg:true} }));
  });
  const form = tree.root
    .findAllByType("form")
    .find((f: any) => f.props.action === "bulk.dispense");
  assert(form);
  const fields = form.props.fields;
  assert.equal(fields.find((f: any) => f.name === "reason").type, "hidden");
  assert.equal(fields.find((f: any) => f.name === "supplied").required, true);
  const data = {
    ...Object.fromEntries(fields.map((f: any) => [f.name, f.value])),
    meterReadingGrams: 106000,
    operationKey: "stable-operation",
  };
  await assert.rejects(
    () => form.props.api("bulk.dispense", { ...data, supplied: false }),
    /actual full gas supply/,
  );
  assert.equal(calls.length, 0);
  await form.props.api("bulk.dispense", { ...data, supplied: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].d.supplied, undefined);
  assert.equal(calls[0].d.meterReadingGrams, 106000);
  assert.equal(calls[0].d.version, 2);
  assert.equal(calls[0].d.operationKey, "stable-operation");
  assert.match(calls[0].d.reason, /explicitly confirmed/);
  await act(async () => tree.unmount());
});

test("SEAM-ADDRESS-FIELDS: product checkout’s recognised draft area enables explicit pin confirmation without reselecting that area",async()=>{
 (globalThis as any).seamProfile={user:{id:'customer',name:'Synthetic'},addresses:[],deliveryLocations:[{id:'lekki',name:'Lekki'}]};let tree:any;
 await act(async()=>{tree=create(React.createElement(CheckoutFields,{user:{id:'customer',name:'Synthetic'},zones:['Lekki'],draftStreet:'12 Synthetic Street, Lekki'}),{createNodeMock:()=>({})});});
 const input=()=>tree.root.findAllByType('input').find((n:any)=>n.props.placeholder==='6.45, 3.46');
 await act(async()=>input().props.onChange({target:{value:'6.45,3.46'}}));await act(async()=>findButton(tree,'Use this location').props.onClick());
 const check=tree.root.findAllByType('input').find((n:any)=>n.props.type==='checkbox');assert.equal(check.props.disabled,false);await act(async()=>check.props.onChange({target:{checked:true}}));
 const hidden=tree.root.findAllByType('input').find((n:any)=>n.props.name==='deliveryPin');assert.equal(JSON.parse(hidden.props.value).addressKey,'12 synthetic street, lekki|lekki');await act(async()=>tree.unmount());
});
