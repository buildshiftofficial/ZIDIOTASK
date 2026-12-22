import React,{useState}from'react';import{createRoot}from'react-dom/client'
import{HashRouter,NavLink,Routes,Route}from'react-router-dom'
import{LayoutDashboard,ListChecks,FolderKanban,LogOut,Plus,Trash2}from'lucide-react'
import{useData,id,api,API}from'./store';import{Dashboard,Tasks,Projects,TaskForm}from'./views';import'./index.css'
const Logo=()=><div className="flex items-center gap-2"><img src="/favicon.svg" className="w-8" alt=""/><h2 className="tracking-tight">ZIDIOTASK</h2></div>
function App(){
const[auth,setAuth]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('za'))}catch{return null}}),[edit,setEdit]=useState(null),[toast,setToast]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[isNew,setNew]=useState(false)
const signIn=a=>{a?sessionStorage.setItem('za',JSON.stringify(a)):sessionStorage.removeItem('za');setAuth(a);setEdit(null)}
const fail=e=>{if(e.status===401)signIn(null);setError(e.message+'. Reload to see what was saved.')}
const[data,set]=useData(auth?.token,fail),user=auth?.name
const enter=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));setError('')
if(!API)return f.name.trim()&&signIn({name:f.name.trim()})
setBusy(true);try{signIn(await api(isNew?'/api/register':'/api/login',null,'POST',f))}catch(x){setError(x.message)}setBusy(false)}
const say=m=>{setToast(m);setTimeout(()=>setToast(''),2000)}
const save=task=>{set(d=>({...d,tasks:task.id?d.tasks.map(x=>x.id===task.id?task:x):[...d.tasks,{...task,id:id()}]}));setEdit(null);say(task.id?'Task saved':'Task created')}
const remove=task=>{if(confirm(`Delete “${task.title}”?`)){set(d=>({...d,tasks:d.tasks.filter(x=>x.id!==task.id)}));setEdit(null);say('Task deleted')}}
if(!user)return <form className="card max-w-sm mx-auto mt-24 grid gap-3" onSubmit={enter}><Logo/><p className="text-muted">Plan Smarter. Work Better.</p>
{(!API||isNew)&&<input name="name" required className="input" placeholder="Your name"/>}
{API&&<><input name="email" type="email" required className="input" placeholder="Email"/><input name="password" type="password" minLength="8" maxLength="72" required className="input" placeholder="Password (8+ characters)"/></>}
{error&&<p role="alert" className="text-bad">{error}</p>}
<button className="btn" disabled={busy}>{busy?'Please wait…':!API?'Enter demo':isNew?'Create account':'Log in'}</button>
{API?<button type="button" className="text-muted" onClick={()=>{setNew(!isNew);setError('')}}>{isNew?'I already have an account':'Create a new account'}</button>:<small className="text-muted">Demo mode: data stays in this browser.</small>}</form>
if(!data)return <p role="status" className="p-8 text-muted">{error||'Loading your tasks. A sleeping server can take a minute.'}{error&&<button className="btn ml-3" onClick={()=>location.reload()}>Retry</button>}</p>
const nav=[['/','Overview',LayoutDashboard],['/tasks','My Tasks',ListChecks],['/projects','Projects',FolderKanban]]
const p={data,set,say,open:setEdit,save}
return <HashRouter><div className="md:flex min-h-screen">
<aside className="bg-side p-4 md:w-56 flex md:flex-col gap-3 flex-wrap items-center md:items-stretch border-line border-b md:border-r"><Logo/>
<nav className="flex md:flex-col gap-1">{nav.map(([to,l,I])=><NavLink key={to} to={to} className={({isActive})=>`flex gap-2 p-2 rounded-lg ${isActive?'bg-card text-pink':'text-muted'}`}><I size={20}/>{l}</NavLink>)}</nav>
<button className="flex gap-2 p-2 text-muted md:mt-auto" onClick={()=>{setError('');signIn(null)}}><LogOut size={20}/>Log out</button></aside>
<main className="flex-1 p-4 md:p-8 grid gap-4 content-start min-w-0">
<header className="flex justify-between items-center"><span className="text-muted">Signed in as {user}</span><button className="btn flex gap-1" onClick={()=>setEdit({})}><Plus size={20}/>New task</button></header>
{error&&<p role="alert" className="text-bad">{error}</p>}<Routes><Route path="/" element={<Dashboard {...p} user={user}/>}/><Route path="/tasks" element={<Tasks {...p}/>}/><Route path="/projects" element={<Projects {...p}/>}/></Routes></main></div>
{edit&&<TaskForm task={edit} projects={data.projects} save={save} remove={remove} close={()=>setEdit(null)} Trash={Trash2}/>}
{toast&&<div role="status" className="fixed bottom-4 right-4 card border-pink">{toast}</div>}</HashRouter>}
createRoot(document.getElementById('root')).render(<App/>)
