// Extend only the private disposable preview fixture; never accepts a hosted database.
import {readFile,writeFile} from 'node:fs/promises';
import {createDatabase} from '../apps/web/lib/db';
import {id,hashPassword} from '../apps/web/lib/auth';
if(process.env.DATABASE_URL || process.env.NODE_ENV==='production')throw Error('Local fixture only');
const file='.data/admin-order-modal-qa.json',qa=JSON.parse(await readFile(file,'utf8'));
if(!qa.db.startsWith('/var/folders/')&&!qa.db.startsWith('/tmp/'))throw Error('Expected disposable fixture');
const db=await createDatabase(qa.db);qa.roleEmails={owner:qa.email};
try{
 for(const role of ['manager','finance','driver','customer','commercial','technician']){
  const current=(await db.query('SELECT id FROM users WHERE role=$1 LIMIT 1',[role])).rows[0];const uid=current?.id??id();const email=role+'@saas-qa.example.test';
  if(current)await db.query('UPDATE users SET email=$1,name=$2,password_hash=$3,verified=true WHERE id=$4',[email,'Synthetic '+role,hashPassword(qa.password),uid]);
  else await db.query("INSERT INTO users(id,name,email,password_hash,role,branch_id,verified) VALUES($1,$2,$3,$4,$5,'lagos',true)",[uid,'Synthetic '+role,email,hashPassword(qa.password),role]);
  qa.roleEmails[role]=email;
 }
 await writeFile(file,JSON.stringify(qa),{mode:0o600});console.log('Prepared7 synthetic roles in the private disposable fixture only.');
}finally{await db.close?.();}
