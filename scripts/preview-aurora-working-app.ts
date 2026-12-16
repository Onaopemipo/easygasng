// Isolated browser-test fixture for the real app, never a deployed mock runtime.
import {mkdir,writeFile} from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import {createDatabase} from "../apps/web/lib/db";
import {fixture} from "../tests/helpers/order-tracking-fixture";
assert(!process.env.DATABASE_URL,"Local preview must not connect to a hosted database");
process.env.EASYGAS_BACKGROUND_JOBS="false";
const dir=path.resolve(".data/aurora-working-app");
await mkdir(dir,{recursive:true});
const db=await createDatabase(path.join(dir,"local-db"));
try {
  const f=await fixture(db);
  await f.make();await f.make();
  const accounts=[];
  for(const [role,actor] of Object.entries(f.actors)){
    const row=(await db.query("SELECT id,email,role FROM users WHERE id=$1",[actor.id])).rows[0];
    await db.query("UPDATE users SET name=$1,contact_phone='+2348012345678' WHERE id=$2",["Aurora QA "+role,actor.id]);
    accounts.push({...row,key:role,password:"Tracking-fixture-only-123!"});
  }
  await writeFile(path.join(dir,"local-accounts.json"),JSON.stringify(accounts),{mode:0o600});
  console.log("Isolated real-backend preview prepared; no hosted data used.");
} finally {await db.close();}
