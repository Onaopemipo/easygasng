import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "daily-photo-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
await fs.writeFile(
  path.join(dir, "stubs.tsx"),
  `import React from'react';export const View=p=><view {...p}/>;export const Image=p=><image {...p}/>;export const Switch=p=><switch {...p}/>;export const FieldCaption=p=><caption {...p}/>;export const Text=p=><text {...p}/>;export const TextInput=p=><input {...p}/>;export const Button=p=><button {...p}/>;export const Card=p=><card {...p}/>;export const Copy=p=><copy {...p}/>;export const Title=p=><title {...p}/>;export const useTheme=()=>({colors:{}});export default {expoConfig:{extra:{driverCameraEnabled:true}}};export const requestCameraPermissionsAsync=async()=>({granted:true});export const requestMediaLibraryPermissionsAsync=requestCameraPermissionsAsync;export const launchCameraAsync=async()=>({canceled:false,assets:[{uri:'private:test',mimeType:'image/png',base64:'synthetic-photo'}]});export const launchImageLibraryAsync=launchCameraAsync;export const cacheDirectory='cache:';export const deleteAsync=async()=>{};export const captureFieldEvent=async(...args)=>{globalThis.proofCalls.push(args);};`,
);
await build({
  entryPoints: ["apps/mobile/DriverProof.tsx"],
  outfile: path.join(dir, "proof.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  plugins: [
    {
      name: "native",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve(
          {
            filter:
              /^(react-native|expo-constants|expo-image-picker|expo-file-system\/legacy|\.\/typography|\.\/theme|\.\/CustomerUI|\.\/field-queue)$/,
          },
          () => ({ path: path.join(dir, "stubs.tsx") }),
        );
      },
    },
  ],
});
const Proof = req(path.join(dir, "proof.cjs")).default;
test("DF29-PHOTO: consented proof is encrypted before automatic upload; repeated capture is locked; offline failure retains evidence", async () => {
  let tree: any;
  const prior = (globalThis as any).proofCalls;
  (globalThis as any).proofCalls = [];
  let uploads = 0;
  try {
    await act(async () => {
      tree = create(
        React.createElement(Proof, {
          userId: "driver",
          order: { id: "order", attempt: { id: "attempt" } },
          galleryApproved: true,
          autoUpload: true,
          onQueued: async () => {
            assert.equal((globalThis as any).proofCalls.length, 1);
            uploads++;
            throw new Error("Connection unavailable; encrypted photo retained");
          },
        }),
      );
    });
    const capture = () =>
      tree.root
        .findAllByType("button")
        .find((x: any) => x.props.label === "Take Photo");
    await act(async () => capture().props.onPress());
    assert.equal(uploads, 0);
    assert.equal((globalThis as any).proofCalls.length, 0);
    await act(async () => {
      tree.root
        .findByType("input")
        .props.onChangeText("Synthetic refill evidence");
      tree.root.findByType("switch").props.onValueChange(true);
    });
    await act(async () => {
      await Promise.all([capture().props.onPress(), capture().props.onPress()]);
    });
    assert.equal(uploads, 1);
    assert.equal((globalThis as any).proofCalls.length, 1);
    assert.equal((globalThis as any).proofCalls[0][4].attemptId, "attempt");
    assert(JSON.stringify(tree.toJSON()).includes("encrypted photo retained"));
  } finally {
    if (tree) await act(async () => tree.unmount());
    (globalThis as any).proofCalls = prior;
  }
});
