import {z} from 'zod';
import {allow,AppError,type Actor} from './auth';
import {one,type SQL} from './db';

/** Select existing sources; issue/draft mutations retain their canonical guards. */
export async function invoiceSources(tx: SQL,user: Actor,input: unknown) {
  allow(user,['owner','finance']);
  if(user.privilege_overrides?.['finance.view']==='deny'||user.privilege_overrides?.['finance.manage']==='deny')
    throw new AppError(403,'Financial invoice access has been revoked.');
  if(user.role!=='owner'&&!user.branch_id)throw new AppError(403,'A finance branch is required.');
  const d=z.object({search:z.string().trim().max(100).default(''),kind:z.enum(['all','order','service']).default('all'),page:z.coerce.number().int().positive().max(100000).default(1)}).strict().parse(input);
  const sql=`WITH sources AS (
    SELECT o.id,'order'::text kind,o.reference,u.name customer_name,o.branch_id,o.status,o.created_at
    FROM orders o JOIN users u ON u.id=o.customer_id
    WHERE o.status<>'cancelled' AND NOT EXISTS (SELECT 1 FROM customer_invoices i WHERE i.order_id=o.id)
    UNION ALL
    SELECT b.id,'service',b.reference,u.name,b.branch_id,b.status,b.created_at
    FROM service_bookings b JOIN users u ON u.id=b.customer_id
    WHERE b.status NOT IN ('cancelled','rejected') AND NOT EXISTS (SELECT 1 FROM customer_invoices i WHERE i.booking_id=b.id)
  ) SELECT * FROM sources WHERE ($1::text IS NULL OR branch_id=$1) AND ($2='all' OR kind=$2)
    AND ($3='' OR position(lower($3) IN lower(reference||' '||customer_name))>0)`;
  const args=[user.role==='owner'?null:user.branch_id,d.kind,d.search];
  const total=Number((await one(tx,`SELECT count(*) n FROM (${sql}) q`,args))!.n);
  const rows=(await tx.query(sql+' ORDER BY created_at DESC,id DESC LIMIT 8 OFFSET $4',[...args,(d.page-1)*8])).rows;
  return {rows,total,page:d.page,pageSize:8};
}
