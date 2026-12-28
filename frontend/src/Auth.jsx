import { useEffect, useState } from 'react';
import App, { Icon } from './App.jsx';

async function call(path, body) {
  const res = await fetch(`/api/auth/${path}`, body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(res.status===204)return null;
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data)throw Object.assign(new Error(data?.error||'Cannot reach the server.'),{status:res.status});
  return data;
}
export default function Auth(){
  const [user,setUser]=useState(undefined);
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({username:'',password:''});
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [visible,setVisible]=useState(false);
  const set=e=>setForm({...form,[e.target.name]:e.target.value});
  useEffect(()=>{const expired=()=>setUser(null);window.addEventListener('unauthorized',expired);call('me').then(setUser).catch(err=>{setUser(null);if(err.status!==401)setError(err.message);});return()=>window.removeEventListener('unauthorized',expired);},[]);
  async function submit(e){e.preventDefault();setBusy(true);setError('');try{setUser(await call(mode,form));setForm({username:'',password:''});}catch(err){setError(err.message);}finally{setBusy(false);}}
  async function logout(){try{await call('logout',{});setUser(null);setError('');}catch(err){window.alert(err.message);}}
  if(user===undefined)return <main className="auth-loading"><span className="brand-icon"><Icon name="logo"/></span><p>Loading your workspace…</p></main>;
  if(user)return <App key={user.username} user={user} onLogout={logout}/>;
  return <main className="auth-layout">
    <section className="auth-visual"><a className="brand" href="#login"><span className="brand-icon"><Icon name="logo"/></span><span>TaskFlow<small>YOUR PRODUCTIVITY SPACE</small></span></a><div className="auth-visual-content"><span className="auth-tag">A LITTLE BETTER, EVERY DAY.</span><h1>Big things start<br/>with <em>one task.</em></h1><p>Clear your mind, organize your day, and make space for what matters.</p><div className="auth-preview"><span className="preview-icon"><Icon name="check" size={24}/></span><div><strong>Make today count.</strong><small>One task at a time.</small></div><span className="preview-dots">•••</span></div></div><small className="auth-foot">YOUR SPACE TO GET THINGS DONE.</small></section>
    <section className="auth-main" id="login"><div className="auth-mobile-brand"><span className="brand-icon"><Icon name="logo"/></span>TaskFlow<span>.</span></div><form className="form auth-form" onSubmit={submit}><span className="form-kicker">YOUR PERSONAL WORKSPACE</span><h2>{mode==='login'?'Welcome back.':'Let’s get started.'}</h2><p>{mode==='login'?'Enter your details to access your workspace.':'Create an account to start organizing your day.'}</p>{error&&<p className="notice error" role="alert"><Icon name="alert"/>{error}</p>}<label>Username<input name="username" value={form.username} onChange={set} autoComplete="username" placeholder="Your username" required/></label><label>Password <span className="label-hint">At least 8 characters</span><div className="password-wrap"><input type={visible?'text':'password'} name="password" value={form.password} onChange={set} required autoComplete={mode==='login'?'current-password':'new-password'} placeholder="Enter your password"/><button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}><Icon name="eye" size={19}/></button></div></label><button className="primary auth-submit" disabled={busy}>{busy?'Please wait…':mode==='login'?'Log in':'Create account'} <Icon name="right" size={18}/></button><div className="auth-switch">{mode==='login'?'New to TaskFlow?':'Already have an account?'} <button type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setError('');setVisible(false);}}>{mode==='login'?'Create an account':'Log in'}</button></div></form><small className="auth-bottom">A little progress is still progress.</small></section>
  </main>;
}
