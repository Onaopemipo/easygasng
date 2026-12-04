"use client";
import { RelatedOrderButton, RelatedCustomerButton } from "./related-record-details";
import { RecordTable } from "./record-table";
import React,{useEffect,useState} from 'react';
import {api,Modal,Notice,Loading} from './ui';
import {documentMoney as money} from '../../../packages/business-rules/src/financial-document';
import OrderInvoice from './order-invoice';
import {OperationForm} from './operations-completion';
import {nairaToKobo} from '../../../packages/business-rules/src/pos-money';

export type InvoiceSource={id:string;kind:'order'|'service';reference:string};
export type InvoiceTask={mode:'create'|'draft'|'correct';source?:InvoiceSource};
export function ReconciliationInvoiceActions({task,onClose}:{task:InvoiceTask;onClose:()=>void}){
  const [selected,setSelected]=useState<InvoiceSource|null>(task.source??null);
  return <Modal title={task.mode==='correct'?'Correct or void invoice':task.mode==='draft'?'Manage service invoice drafts':'Create invoice'} onClose={onClose} className="compact-dialog">
    {selected?<><p><strong>{selected.reference}</strong> · {selected.kind==='service'?'Service booking':'Product order'}</p>
      {task.mode==='correct'?<InvoiceCorrectionEditor source={selected}/>:<OrderInvoice key={selected.id} embedded canIssue orderId={selected.kind==='order'?selected.id:undefined} bookingId={selected.kind==='service'?selected.id:undefined}/>}
    </>:<InvoiceSourcePicker kind={task.mode==='draft'?'service':'all'} onSelect={setSelected}/>}
  </Modal>;
}

function InvoiceSourcePicker({kind,onSelect}:{kind:'all'|'service';onSelect:(s:InvoiceSource)=>void}){
  const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[revision,setRevision]=useState(0),[data,setData]=useState<any>(null),[error,setError]=useState('');
  useEffect(()=>{const controller=new AbortController();setData(null);setError('');
    api('documents.sources?'+new URLSearchParams({search:query,kind,page:String(page)}),undefined,{signal:controller.signal}).then(r=>{if(!controller.signal.aborted)setData(r)}).catch(e=>{if(!controller.signal.aborted)setError(e.message)});
    return()=>controller.abort();
  },[query,kind,page,revision]);
  return <section className="stack">
    <p>Choose an existing order or service booking. Invoice amounts come from that record. Already invoiced and cancelled sources are excluded; service approval checks still apply before issue.</p>
    <form className="compact-toolbar" onSubmit={e=>{e.preventDefault();setPage(1);setQuery(search)}}><label style={{flex:"1 1 240px",minWidth:0}}>Find order or booking<input value={search} onChange={e=>setSearch(e.target.value)} maxLength={100} placeholder="Reference or customer name"/></label><button className="button secondary">Search sources</button></form>
    {error?<><Notice type="error" message={error}/><button className="button secondary" onClick={()=>setRevision(v=>v+1)}>Retry source search</button></>:!data?<Loading label="Loading invoice sources"/>:<>
      {!data.rows.length?<p>No matching uninvoiced sources. Create an order or service booking first, or change the search.</p>:<div className="table-scroll"><RecordTable detailTitle="Invoice source details"><thead><tr><th>Source</th><th>Customer</th><th>Status</th><th>Action</th></tr></thead><tbody>{data.rows.map((r:any)=><tr key={r.kind+':'+r.id}><td>{r.kind==='order'?<RelatedOrderButton id={r.id}>{r.reference}</RelatedOrderButton>:r.reference}<small>{r.kind==='service'?'Service':'Order'}</small></td><td><RelatedCustomerButton id={r.customer_id} orderId={r.kind==='order'?r.id:undefined}>{r.customer_name}</RelatedCustomerButton></td><td>{r.status.replaceAll('_',' ')}</td><td><button className="button secondary" style={{whiteSpace:"nowrap"}} aria-label={"Select "+r.reference} onClick={()=>onSelect(r)}>Select</button></td></tr>)}</tbody></RecordTable></div>}
      <nav className="compact-pagination" aria-label="Invoice source pages"><span>{data.total} sources · Page {page}</span><button className="button secondary" disabled={page<=1} onClick={()=>setPage(v=>v-1)}>Previous sources</button><button className="button secondary" disabled={page*8>=data.total} onClick={()=>setPage(v=>v+1)}>Next sources</button></nav>
    </>}
  </section>;
}

function InvoiceCorrectionEditor({source}:{source:InvoiceSource}){
  const context={[source.kind==='service'?'bookingId':'orderId']:source.id};
  const [data,setData]=useState<any>(null),[error,setError]=useState(''),[revision,setRevision]=useState(0),[pending,setPending]=useState(false);
  useEffect(()=>{let current=true;setData(null);setError('');api('invoice.corrections',context).then(r=>{if(current)setData(r)}).catch(e=>{if(current)setError(e.message)});return()=>{current=false}},[source.id,source.kind,revision]);
  const reload=()=>setRevision(v=>v+1);
  return <section className="stack" data-submit-pending={pending?'true':undefined}>
    <p>Issued invoices and verified payments are retained. Correct amounts with a credit/debit note, or void an unpaid invoice. Existing verification and approval rules apply.</p>
    {error?<><Notice type="error" message={error}/><button className="button secondary" onClick={reload}>Retry invoice history</button></>:!data?<Loading label="Loading current invoice balance"/>:<>
      <p>Current total: <strong>{money(data.totalKobo)}</strong> · Verified paid: {money(data.paidKobo)} · Balance: {money(data.amountDueKobo)}</p>
      {data.voided?<Notice message="This invoice is voided. The original document and its history are retained."/>:<OperationForm key={'propose:'+revision} title="Correct or void invoice" action="invoice.correction.propose" onPendingChange={setPending} onDone={reload}
        fields={[
          {name:'kind',label:'Action',options:[{value:'credit',label:'Reduce amount — credit note'},{value:'debit',label:'Increase amount — debit note'},...(Number(data.paidKobo)===0?[{value:'void',label:'Void unpaid invoice'}]:[])]},
          {name:'amount',label:'Adjustment amount (₦)',visibleWhen:v=>v.kind!=='void',essential:true},
          {name:'reason',label:'Reason for correction or void'},
        ]}
        mapRequest={d=>({...context,kind:d.kind,amountKobo:d.kind==='void'?Number(data.totalKobo):nairaToKobo(d.amount),reason:d.reason})}/>
      }
      <h3>Invoice correction history</h3>
      {!data.notes.length?<p>No correction notes recorded.</p>:data.notes.map((n:any)=><article className="panel stack" key={n.id}><p><strong>{n.kind} note #{n.sequence}</strong> · {money(n.amount_kobo)} · {n.state}</p><p>{n.reason}</p>{n.state==='pending'&&<OperationForm title={'Submit decision for note #'+n.sequence} action="invoice.correction.decide" onPendingChange={setPending} onDone={reload}
        fields={[{name:'decision',label:'Decision',essential:true,options:[{value:'',label:'Choose a decision'},{value:'approve',label:'Approve correction'},{value:'reject',label:'Reject correction'}]},{name:'reason',label:'Review reason'}]}
        mapRequest={d=>{if(!['approve','reject'].includes(d.decision))throw Error('Choose approve or reject.');return {...context,noteId:n.id,approve:d.decision==='approve',reason:d.reason}}}/>}</article>)}
    </>}
  </section>;
}
