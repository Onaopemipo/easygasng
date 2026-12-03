import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {after} from 'node:test';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';import {build} from 'esbuild';
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-wallet-ui-'));after(()=>fs.rm(temp,{recursive:true,force:true}));const req=createRequire(import.meta.url);
await build({stdin:{contents:"export{CustomerWallet}from'./apps/web/components/customer-wallet';export{WalletFunding}from'./apps/web/components/hosted-payment';",resolveDir:process.cwd(),loader:'tsx'},outfile:path.join(temp,'ui.cjs'),bundle:true,format:'cjs',platform:'node',jsx:'automatic',loader:{'.css':'empty'},plugins:[{name:'runtime-dependencies',setup(b){b.onResolve({filter:/^(react|react-dom|next)(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}))}}]});
const{CustomerWallet,WalletFunding}=req(path.join(temp,'ui.cjs'));
test("WALLET-UI: top-up methods render without inventing a receiving bank or claiming an unverified balance",()=>{
 const html=renderToStaticMarkup(React.createElement(WalletFunding));
 assert.match(html,/Top up your wallet/);
 assert.match(html,/Bank transfer · approval required/);
 assert.match(html,/Credit \/ debit card · automatic verification/);
 assert.match(html,/Continue/);
 assert.match(html,/Loading payment methods/);
 assert.doesNotMatch(html,/Account number|type="password"|type="credit-card"/);
});

test("WALLET-QUIET: default wallet shows balance and transactions without mounting funding or document filters",()=>{
 const html=renderToStaticMarkup(React.createElement(CustomerWallet,{data:{balanceKobo:0,entries:[]}}));
 assert.match(html,/Top up wallet/);assert.match(html,/Transactions/);assert.match(html,/Invoices &amp; receipts/);
 assert.doesNotMatch(html,/Search documents|Document status|Top up your wallet|A fresh start/);
});
