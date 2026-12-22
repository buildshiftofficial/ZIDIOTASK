import{useState}from'react'
import{BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer}from'recharts'
import{DragDropContext,Droppable,Draggable}from'@hello-pangea/dnd'
import{STATUSES,PRIORITIES,PEOPLE,day,id}from'./store'
const late=t=>t.status!=='Completed'&&t.due&&t.due<day(0)
const Card=({t,open})=><button onClick={()=>open(t)} className="card w-full text-left"><b>{t.title}</b><div className="text-sm text-muted">{t.priority} priority, {t.assignee}</div><div className={`text-sm ${late(t)?'text-bad':'text-muted'}`}>{t.due?`Due ${t.due}`:'No due date'}</div></button>
const Chart=({title,keys,field,tasks})=><section className="card"><h3 className="mb-2">{title}</h3><ResponsiveContainer height={220}><BarChart data={keys.map(k=>({k,n:tasks.filter(t=>t[field]===k).length}))}><XAxis dataKey="k" stroke="#A6A6A6" fontSize={11}/><YAxis allowDecimals={false} width={24} stroke="#A6A6A6"/><Tooltip contentStyle={{background:'#202020',border:'1px solid #393939'}}/><Bar dataKey="n" name="Tasks" fill="#E94B9B"/></BarChart></ResponsiveContainer></section>
export function Dashboard({data:{tasks,projects},open,user}){
const stats=[['Total tasks',tasks.length],['Completed',tasks.filter(t=>t.status==='Completed').length],['Overdue',tasks.filter(late).length],['Active projects',projects.filter(p=>tasks.some(t=>t.projectId===p.id&&t.status!=='Completed')).length]]
const next=tasks.filter(t=>t.status!=='Completed'&&t.due).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4)
return <><h1 className="text-3xl">Welcome, {user}</h1><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{stats.map(([l,n])=><div key={l} className="card"><div className="text-muted">{l}</div><div className="text-3xl font-bold">{n}</div></div>)}</div>
<div className="grid lg:grid-cols-2 gap-3"><Chart title="Tasks by status" keys={STATUSES} field="status" tasks={tasks}/><Chart title="Tasks by priority" keys={PRIORITIES} field="priority" tasks={tasks}/></div>
<h2>Upcoming and overdue</h2>{next.length?next.map(t=><Card key={t.id} t={t} open={open}/>):<p className="text-muted">Nothing due. Add a task with a due date.</p>}</>}
export function Tasks({data,set,open}){
const[q,setQ]=useState(''),[pr,setPr]=useState(''),[pid,setPid]=useState(''),[list,setList]=useState(false)
const shown=data.tasks.filter(t=>t.title.toLowerCase().includes(q.toLowerCase())&&(!pr||t.priority===pr)&&(!pid||t.projectId===pid)).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'))
const drop=({destination,draggableId})=>destination&&set(d=>({...d,tasks:d.tasks.map(t=>t.id===draggableId?{...t,status:destination.droppableId}:t)}))
return <><h1 className="text-3xl">My Tasks</h1><div className="flex flex-wrap gap-2 *:flex-1"><input className="input" placeholder="Search tasks" value={q} onChange={e=>setQ(e.target.value)}/>
<select className="input" value={pr} onChange={e=>setPr(e.target.value)}><option value="">All priorities</option>{PRIORITIES.map(x=><option key={x}>{x}</option>)}</select>
<select className="input" value={pid} onChange={e=>setPid(e.target.value)}><option value="">All projects</option>{data.projects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
<button className="btn" onClick={()=>setList(!list)}>{list?'Show board':'Show list'}</button></div>
{!shown.length&&<p className="text-muted">No tasks match. Clear the filters or create one.</p>}
{list?shown.map(t=><Card key={t.id} t={t} open={open}/>):<DragDropContext onDragEnd={drop}><div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">{STATUSES.map(s=><Droppable droppableId={s} key={s}>{p=><div ref={p.innerRef} {...p.droppableProps} className="bg-side rounded-lg p-2 min-h-32"><h3 className="p-1 mb-2">{s}</h3>{shown.filter(t=>t.status===s).map((t,i)=><Draggable key={t.id} draggableId={t.id} index={i}>{g=><div ref={g.innerRef} {...g.draggableProps} {...g.dragHandleProps} className="mb-2"><Card t={t} open={open}/></div>}</Draggable>)}{p.placeholder}</div>}</Droppable>)}</div></DragDropContext>}</>}
export function Projects({data,set,say}){
const add=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.name.trim())return;set(d=>({...d,projects:[...d.projects,{...f,id:id()}]}));e.target.reset();say('Project created')}
const del=p=>confirm(`Delete “${p.name}” and its tasks?`)&&set(d=>({projects:d.projects.filter(x=>x.id!==p.id),tasks:d.tasks.filter(t=>t.projectId!==p.id)}))
const change=(pid,k,v)=>set(d=>({...d,projects:d.projects.map(x=>x.id===pid?{...x,[k]:v}:x)}))
return <><h1 className="text-3xl">Projects</h1><form onSubmit={add} className="card grid md:grid-cols-4 gap-2"><input name="name" required className="input" placeholder="Project name"/><input name="description" className="input" placeholder="Description"/><input name="deadline" type="date" className="input"/><button className="btn">Create project</button></form>
{data.projects.map(p=>{const ts=data.tasks.filter(t=>t.projectId===p.id),pct=ts.length?Math.round(ts.filter(t=>t.status==='Completed').length/ts.length*100):0
return <section key={p.id} className="card grid gap-2"><input aria-label="Project name" className="input font-bold" value={p.name} onChange={e=>change(p.id,'name',e.target.value)}/><input aria-label="Description" className="input" value={p.description} onChange={e=>change(p.id,'description',e.target.value)}/><input aria-label="Deadline" type="date" className="input" value={p.deadline||''} onChange={e=>change(p.id,'deadline',e.target.value)}/><progress className="w-full accent-pink" value={pct} max="100"/><div className="flex justify-between text-muted"><span>{pct}% of {ts.length} tasks complete</span><button className="text-bad" onClick={()=>del(p)}>Delete project</button></div></section>})}</>}
export function TaskForm({task,projects,save,remove,close,Trash}){
const[f,setF]=useState({title:'',description:'',status:'To Do',priority:'Medium',due:'',assignee:PEOPLE[0],projectId:projects[0]?.id||'',...task})
const field=(k,opts)=>{const props={className:'input',value:f[k],onChange:e=>setF({...f,[k]:e.target.value}),'aria-label':k};return opts?<select {...props}>{opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>:<input {...props} type={k==='due'?'date':'text'}/>}
const same=a=>a.map(x=>[x,x])
return <div className="fixed inset-0 bg-black/70 grid place-items-center p-4 z-10"><form className="card w-full max-w-md grid gap-2 max-h-full overflow-auto" onSubmit={e=>{e.preventDefault();if(f.title.trim())save(f)}}><h2>{task.id?'Edit task':'New task'}</h2>
<input autoFocus required className="input" placeholder="Title" value={f.title} onChange={e=>setF({...f,title:e.target.value})}/><textarea className="input" placeholder="Description" value={f.description} onChange={e=>setF({...f,description:e.target.value})}/>
{field('status',same(STATUSES))}{field('priority',same(PRIORITIES))}{field('assignee',same(PEOPLE))}{field('projectId',[['','No project'],...projects.map(p=>[p.id,p.name])])}{field('due')}
<div className="flex gap-2 justify-end">{task.id&&<button type="button" aria-label="Delete task" className="mr-auto text-bad" onClick={()=>remove(task)}><Trash/></button>}<button type="button" onClick={close}>Cancel</button><button className="btn">Save task</button></div></form></div>}
