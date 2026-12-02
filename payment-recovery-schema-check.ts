// Read-only deployment prerequisite; runtime never migrates or gains DDL.
import {createDatabase,one} from './apps/web/lib/db';
if(process.env.EASYGAS_CLIENT_DEMO!=='true'||process.env.APP_URL!=='https://easygas-client-demo.vercel.app'||!process.env.DATABASE_URL)throw Error('Restricted to existing EasyGas client demo.');
const db=await createDatabase();
try {
 if(!await one(db,"SELECT version FROM schema_migrations WHERE version='087'"))throw Error('Apply reviewed migration087 with the migration owner before publishing.');
 for(const table of ['payment_refunds','payment_refund_observations','payment_settlement_reviews','payment_settlement_items']) {
  const s=await one(db,"SELECT relrowsecurity AND relforcerowsecurity AS forced,has_table_privilege(current_user,$1,'SELECT') AND has_table_privilege(current_user,$1,'INSERT') AS permitted,has_table_privilege(current_user,$1,'DELETE') AS deletes,has_schema_privilege(current_user,current_schema(),'CREATE') AS ddl FROM pg_class WHERE oid=to_regclass($1)",[table]);
  if(!s?.forced||!s.permitted||s.deletes||s.ddl)throw Error('Payment recovery requires forced RLS and restricted runtime permissions.');
  const updates=await one(db,"SELECT has_table_privilege(current_user,$1,'UPDATE') AS allowed",[table]);
  if(updates?.allowed!==(table==='payment_refunds'))throw Error('Payment recovery update grants must preserve immutable observations and settlements.');
 }
 console.log('Read-only payment recovery schema087, forced RLS and restricted runtime verified.');
}finally{await db.close?.();}
