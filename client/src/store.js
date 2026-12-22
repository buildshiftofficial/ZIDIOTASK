import{useEffect,useRef,useState}from'react'
export const STATUSES=['To Do','In Progress','In Review','Completed'],PRIORITIES=['Low','Medium','High','Urgent'],PEOPLE=['Asha (demo)','Kabir (demo)','Meera (demo)']
export const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA')}
export const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6)
const t=(title,status,priority,due,assignee,projectId)=>({id:id(),title,status,priority,due:day(due),assignee,projectId,description:''})
const seed={projects:[{id:'p1',name:'Website refresh',description:'Demo project'},{id:'p2',name:'Mobile launch',description:'Demo project'}],
tasks:[t('Draft homepage copy','To Do','Medium',3,PEOPLE[0],'p1'),t('Design onboarding','In Progress','High',1,PEOPLE[1],'p2'),t('Fix signup errors','In Review','Urgent',-1,PEOPLE[2],'p2'),t('Audit page speed','Completed','Low',-3,PEOPLE[0],'p1')]}
export const API=(import.meta.env.VITE_API_URL||'').replace(/\/$/,'')
export async function api(path,token,method='GET',body){
const r=await fetch(API+path,{method,headers:{'Content-Type':'application/json',...(token&&{Authorization:`Bearer ${token}`})},body:body&&JSON.stringify(body)})
const out=r.status===204?null:await r.json().catch(()=>({}))
if(!r.ok)throw Object.assign(new Error(out?.error||'Request failed'),{status:r.status})
return out}
const local=()=>{try{return JSON.parse(localStorage.getItem('zidio'))||seed}catch{return seed}}
export function useData(token,fail){
const[data,setData]=useState(API?null:local),ref=useRef(data),queue=useRef(Promise.resolve())
const put=d=>{ref.current=d;setData(d)}
useEffect(()=>{if(!API)return;put(null);if(!token)return;let on=true;api('/api/data',token).then(d=>on&&put(d)).catch(e=>on&&fail(e));return()=>{on=false}},[token])
useEffect(()=>{if(API||!data)return;try{localStorage.setItem('zidio',JSON.stringify(data))}catch{/* storage unavailable */}},[data])
// apply the change on screen, then send only the rows that differ, in order
const set=change=>{const old=ref.current,next=change(old);put(next);if(!API)return
for(const kind of['projects','tasks']){
const send=(rowId,method,body)=>{queue.current=queue.current.then(()=>api(`/api/${kind}/${rowId}`,token,method,body)).catch(fail)}
for(const row of next[kind])if(!old[kind].includes(row))send(row.id,'PUT',row)
for(const row of old[kind])if(!next[kind].some(x=>x.id===row.id))send(row.id,'DELETE')}}
return[data,set]}
