import { useEffect, useState } from 'react';
import { PAGE_SIZE, deleteTask, listPage, listTasks, saveTask } from './api.js';
import { STATUSES } from './status.js';
import TaskForm from './TaskForm.jsx';

export function Icon({ name, size = 20 }) {
  const paths = {
    logo:<><path d="M5 12l4 4L19 6"/><path d="M12 3a9 9 0 1 0 9 9"/></>,
    grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    list:<><path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></>,
    plus:<path d="M12 5v14M5 12h14"/>,
    logout:<><path d="M10 17l5-5-5-5m5 5H3M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></>,
    menu:<path d="M4 6h16M4 12h16M4 18h16"/>,
    close:<path d="M6 6l12 12M18 6 6 18"/>,
    search:<><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check:<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
    circle:<circle cx="12" cy="12" r="9"/>,
    edit:<><path d="m16 3 5 5-11 11-6 1 1-6L16 3zM13 6l5 5"/></>,
    trash:<><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></>,
    calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    left:<path d="m15 18-6-6 6-6"/>,
    right:<path d="m9 18 6-6-6-6"/>,
    arrow:<path d="M7 17 17 7M7 7h10v10"/>,
    alert:<><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></>,
    eye:<><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const summary = [
  { key:'total', label:'All tasks', icon:'list', color:'violet' },
  { key:'to_do', label:'To do', icon:'circle', color:'blue' },
  { key:'in_progress', label:'In progress', icon:'clock', color:'orange' },
  { key:'completed', label:'Completed', icon:'check', color:'green' }
];
const dateLabel = value => {
  if (!value) return 'No due date';
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}).format(d);
};
const todayKey = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

export default function App({ user, onLogout }) {
  const [tasks,setTasks]=useState([]);
  const [counts,setCounts]=useState(null);
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('');
  const [sort,setSort]=useState('newest');
  const [page,setPage]=useState(1);
  const [total,setTotal]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [editing,setEditing]=useState(null);
  const [busy,setBusy]=useState(null);
  const [version,setVersion]=useState(0);
  const [view,setView]=useState('dashboard');
  const [menu,setMenu]=useState(false);
  const [confirmTask,setConfirmTask]=useState(null);
  const reload=()=>setVersion(v=>v+1);

  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);
    listTasks('','',controller.signal).then(all=>setCounts({total:all.length,...Object.fromEntries(Object.keys(STATUSES).map(s=>[s,all.filter(t=>t.status===s).length]))})).catch(err=>{if(err.name!=='AbortError')setCounts(null);});
    listPage(search,status,sort,page,controller.signal).then(data=>{
      const last=Math.max(1,Math.ceil(data.total/PAGE_SIZE));
      if(page>last){setPage(last);return;}
      setTasks(data.tasks);setTotal(data.total);setError('');setLoading(false);
    }).catch(err=>{if(err.name!=='AbortError'){setError(err.message);setLoading(false);}});
    return ()=>controller.abort();
  },[search,status,sort,page,version]);

  useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setMessage(''),4000);return()=>clearTimeout(timer);},[message]);
  useEffect(()=>{if(!editing&&!confirmTask)return;const key=e=>{if(e.key==='Escape'){if(editing)setEditing(null);else setConfirmTask(null);}if(e.key==='Tab'){const modal=document.querySelector('.modal');const items=modal&&[...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')];if(!items?.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[editing,confirmTask]);

  async function run(id,action,success){
    setBusy(id);setError('');setMessage('');
    try{await action();setMessage(success);reload();return true;}catch(err){setError(err.message);return false;}finally{setBusy(null);}
  }
  const chooseStatus=value=>{setStatus(value);setPage(1);setView('tasks');setMenu(false);};
  const reset=()=>{setSearch('');setStatus('');setSort('newest');setPage(1);};
  const openForm=task=>{setMessage('');setEditing(task);setMenu(false);};
  const completed=counts?.completed??0;
  const percent=counts?.total?Math.round(completed/counts.total*100):0;
  const filtered=Boolean(search||status);
  const pages=Math.max(1,Math.ceil(total/PAGE_SIZE));
  const displayName=user?.username||'Your workspace';
  const nav=[{label:'Overview',icon:'grid',action:()=>{reset();setView('dashboard');setMenu(false);},active:view==='dashboard'&&!status},{label:'All tasks',icon:'list',action:()=>chooseStatus(''),active:view==='tasks'&&!status},{label:'To do',icon:'circle',action:()=>chooseStatus('to_do'),active:status==='to_do'},{label:'In progress',icon:'clock',action:()=>chooseStatus('in_progress'),active:status==='in_progress'},{label:'Completed',icon:'check',action:()=>chooseStatus('completed'),active:status==='completed'}];

  return <div className="app-shell">
    {menu&&<button className="mobile-overlay" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
    <aside className={`sidebar ${menu?'open':''}`} id="sidebar">
      <a className="brand" href="#workspace" onClick={()=>{reset();setView('dashboard');setMenu(false);}}><span className="brand-icon"><Icon name="logo"/></span><span>TaskFlow<small>YOUR PRODUCTIVITY SPACE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">{nav.map(item=><button key={item.label} className={item.active?'active':''} aria-current={item.active?'page':undefined} onClick={item.action}><Icon name={item.icon}/>{item.label}{item.active&&<span/>}</button>)}</nav>
      <button className="side-create" onClick={()=>openForm({})}><Icon name="plus"/> New task</button>
      <div className="sidebar-bottom"><div className="side-note"><Icon name="check" size={18}/><span>Small steps.<br/>Big progress.</span></div><div className="profile"><span className="avatar">{displayName.charAt(0).toUpperCase()}</span><span className="profile-name"><strong>{displayName}</strong><small>Personal workspace</small></span><button title="Log out" aria-label="Log out" onClick={onLogout}><Icon name="logout"/></button></div></div>
    </aside>
    <div className="workspace" id="workspace">
      <div className="mobile-top"><button aria-label="Open navigation" aria-expanded={menu} aria-controls="sidebar" onClick={()=>setMenu(true)}><Icon name="menu"/></button><span>TaskFlow<span>.</span></span><button className="primary" onClick={()=>openForm({})}><Icon name="plus" size={17}/> New</button></div>
      <main className="dashboard">
        <header className="dashboard-header"><div><div className="eyebrow"><span/> YOUR PERSONAL WORKSPACE</div><h1>{view==='dashboard'?'Make today count.':'Your tasks.'}</h1><p>{view==='dashboard'?`Welcome back, ${displayName}. Here's your task overview.`:'Organize your work and make progress, one task at a time.'}</p></div><button className="primary desktop-create" onClick={()=>openForm({})}><Icon name="plus" size={19}/> Add new task</button></header>
        <section className="stats" aria-label="Task summary">{summary.map(item=><button key={item.key} className={`stat-card ${item.color}`} onClick={()=>chooseStatus(item.key==='total'?'':item.key)}><span className="stat-top"><span>{item.label}</span><span className="stat-icon"><Icon name={item.icon}/></span></span><strong>{counts?counts[item.key]:'—'}</strong><small>{item.key==='total'?'Across your workspace':item.key==='completed'?'Nice work, keep it up!':item.key==='in_progress'?'Keep the momentum going':'Your next steps'}</small></button>)}</section>
        {view==='dashboard'&&<section className="progress-card" aria-label="Completion progress"><div className="progress-icon"><Icon name="arrow"/></div><div className="progress-copy"><strong>Little by little adds up.</strong><span>{counts?`${completed} of ${counts.total} tasks completed`:'Your progress will appear when tasks load.'}</span></div><div className="progress-right"><strong>{counts?`${percent}%`:'—'}</strong><div className="progress-track" role="progressbar" aria-label="Tasks completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{width:`${percent}%`}}/></div></div></section>}
        <section className="tasks-panel" aria-labelledby="tasks-heading">
          <div className="panel-header"><div><h2 id="tasks-heading">{view==='dashboard'?'Your tasks':status?STATUSES[status]:'All tasks'}</h2><p>{filtered?'Results matching your filters':'Everything you need to stay on track.'}</p></div><span className="count-pill">{total} {total===1?'task':'tasks'}</span></div>
          <div className="filters"><div className="search-wrap"><Icon name="search" size={19}/><input type="search" aria-label="Search by title" placeholder="Search tasks by title..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>{search&&<button aria-label="Clear search" onClick={()=>{setSearch('');setPage(1);}}><Icon name="close" size={17}/></button>}</div><select aria-label="Filter by status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{Object.entries(STATUSES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select aria-label="Sort tasks" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="due">Due date</option><option value="title">Title A–Z</option></select>{(filtered||sort!=='newest')&&<button className="reset-button" onClick={reset}>Reset</button>}</div>
          {message&&<div className="notice success" role="status"><Icon name="check"/>{message}<button aria-label="Dismiss message" onClick={()=>setMessage('')}><Icon name="close" size={17}/></button></div>}
          {error&&<div className="notice error" role="alert"><Icon name="alert"/><span>{error}</span><button onClick={reload}>Retry</button></div>}
          {loading?<div className="task-list" aria-label="Loading tasks">{[1,2,3].map(n=><div className="skeleton" key={n}><span/><span/><span/></div>)}</div>:!error&&tasks.length===0?<div className="empty"><span className="empty-icon"><Icon name={filtered?'search':'check'} size={29}/></span><h3>{filtered?'No matching tasks':'A fresh start awaits.'}</h3><p>{filtered?'Try a different search or clear your filters.':'Your workspace is ready. Add your first task to get started.'}</p><button className="primary" onClick={()=>filtered?reset():openForm({})}>{filtered?'Clear filters':'Create a task'}</button></div>:null}
          {!loading&&!error&&tasks.length>0&&<ul className="task-list">{tasks.map(task=>{const overdue=task.due_date&&task.due_date<todayKey()&&task.status!=='completed';return <li key={task.id} className={`task-card ${task.status}`}><span className="task-icon"><Icon name={task.status==='completed'?'check':task.status==='in_progress'?'clock':'circle'} size={22}/></span><div className="task-info"><strong>{task.title}</strong>{task.description&&<p>{task.description}</p>}<small className={overdue?'overdue':''}><Icon name="calendar" size={14}/>{dateLabel(task.due_date)}{overdue&&' · Overdue'}</small></div><div className="task-actions"><select aria-label={`Status of ${task.title}`} className="status-select" value={task.status} disabled={busy===task.id} onChange={e=>run(task.id,()=>saveTask({...task,status:e.target.value}),'Status updated.')} >{Object.entries(STATUSES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button className="icon-button" title="Edit task" aria-label={`Edit ${task.title}`} onClick={()=>openForm(task)}><Icon name="edit" size={18}/></button><button className="icon-button danger" title="Delete task" aria-label={`Delete ${task.title}`} disabled={busy===task.id} onClick={()=>setConfirmTask(task)}><Icon name="trash" size={18}/></button></div></li>;})}</ul>}
          {!loading&&!error&&total>PAGE_SIZE&&<nav className="pagination" aria-label="Task pages"><span>Showing {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,total)} of {total}</span><div><button aria-label="Previous page" onClick={()=>setPage(page-1)} disabled={page===1}><Icon name="left" size={17}/></button><span>Page {page} of {pages}</span><button aria-label="Next page" onClick={()=>setPage(page+1)} disabled={page>=pages}><Icon name="right" size={17}/></button></div></nav>}
        </section>
        <footer>Built for better days. <span>One task at a time.</span></footer>
      </main>
    </div>
    {editing&&<div className="modal-backdrop" onClick={()=>setEditing(null)}><section className="modal" role="dialog" aria-modal="true" aria-label={editing.id?'Edit task':'Create task'} onClick={e=>e.stopPropagation()}><button className="modal-close" aria-label="Close form" onClick={()=>setEditing(null)}><Icon name="close"/></button><TaskForm task={editing} onCancel={()=>setEditing(null)} onSaved={text=>{setEditing(null);setMessage(text);reload();}}/></section></div>}
    {confirmTask&&<div className="modal-backdrop" onClick={()=>setConfirmTask(null)}><section className="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" onClick={e=>e.stopPropagation()}><span className="empty-icon delete-icon"><Icon name="trash" size={27}/></span><h2 id="delete-title">Delete this task?</h2><p>“{confirmTask.title}” will be permanently removed. This action cannot be undone.</p><div className="actions"><button autoFocus onClick={()=>setConfirmTask(null)}>Cancel</button><button className="delete-button" disabled={busy===confirmTask.id} onClick={async()=>{if(await run(confirmTask.id,()=>deleteTask(confirmTask.id),'Task deleted.'))setConfirmTask(null);}}>Delete task</button></div></section></div>}
  </div>;
}
