import {useEffect,useRef,useState,useCallback} from 'react'
import {motion,AnimatePresence,MotionConfig} from 'framer-motion'
import {supabase as sb} from './supabase'
const RX={like:'👍',love:'❤️',wow:'😮',haha:'😂',sad:'😢'}
const IMG=['image/jpeg','image/png','image/webp']
async function up(uid,f,pdf){
 if(!(pdf?f.type==='application/pdf':IMG.includes(f.type)))throw Error(pdf?'PDF only':'jpg/png/webp only')
 if(f.size>10485760)throw Error('Max 10MB per file')
 const p=`${uid}/${Date.now()}-${f.name.replace(/[^\w.]/g,'_')}`
 const {error}=await sb.storage.from('media').upload(p,f);if(error)throw error
 return sb.storage.from('media').getPublicUrl(p).data.publicUrl}
const Disc=({s=40})=><svg width={s} height={s} viewBox="0 0 100 100" style={{filter:'drop-shadow(0 0 8px #22d3ee)'}}><g className="spin"><circle cx="50" cy="50" r="46" fill="#031a22" stroke="#22d3ee" strokeWidth="3"/><circle cx="50" cy="50" r="30" fill="none" stroke="#22d3ee55"/><circle cx="50" cy="50" r="14" fill="none" stroke="#22d3ee55"/><path d="M50 4V96M4 50H96" stroke="#22d3ee44"/><circle cx="50" cy="50" r="4" fill="#22d3ee"/></g></svg>
function Stars(){const r=useRef();useEffect(()=>{const c=r.current,x=c.getContext('2d');let w=c.width=c.offsetWidth,h=c.height=c.offsetHeight,id
 const S=Array.from({length:90},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.4+.3,v:Math.random()*.15+.03}))
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const d=()=>{x.clearRect(0,0,w,h);x.fillStyle='#cffafe';S.forEach(s=>{x.globalAlpha=.4+.6*Math.abs(Math.sin(Date.now()/1500+s.x));x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();if(!still){s.y-=s.v;if(s.y<0)s.y=h}});if(!still)id=requestAnimationFrame(d)}
 d();return()=>cancelAnimationFrame(id)},[]);return <canvas ref={r} className="absolute inset-0 w-full h-full"/>}
const Fade=({children,i=0})=><motion.div initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:Math.min(i,4)*.05}}>{children}</motion.div>
const Av=({u,s=36})=>u?.avatar_url?<img src={u.avatar_url} style={{width:s,height:s}} className="rounded-full object-cover border border-ac/40"/>:<div style={{width:s,height:s}} className="rounded-full bg-[#141414] border border-ac/40 grid place-items-center text-ac">{u?.username?.[0]?.toUpperCase()||'?'}</div>

function Auth({go,say}){const [up_,setUp]=useState(false),[f,setF]=useState({email:'',password:'',username:''})
 const sub=async e=>{e.preventDefault();const r=up_?await sb.auth.signUp({email:f.email,password:f.password,options:{data:{username:f.username}}}):await sb.auth.signInWithPassword(f)
  if(r.error)return say(r.error.message);say(up_&&!r.data.session?'Check your email to confirm':'Welcome!');if(r.data.session)go('home')}
 return <form onSubmit={sub} className="card max-w-sm mx-auto p-5 space-y-3 hover:transform-none"><h2 className="text-xl font-bold text-white">{up_?'Create account':'Log in'}</h2>
 {up_&&<input className="inp" placeholder="Username" required minLength={3} value={f.username} onChange={e=>setF({...f,username:e.target.value})}/>}
 <input className="inp" type="email" placeholder="Email" required value={f.email} onChange={e=>setF({...f,email:e.target.value})}/>
 <input className="inp" type="password" placeholder="Password (6+)" required minLength={6} value={f.password} onChange={e=>setF({...f,password:e.target.value})}/>
 <button className="btn w-full">{up_?'Sign up':'Log in'}</button><button type="button" className="text-sm text-ac" onClick={()=>setUp(!up_)}>{up_?'Have an account? Log in':'New here? Sign up'}</button></form>}

function Comments({id,me,say}){const [c,setC]=useState([]),[t,setT]=useState('')
 const load=useCallback(async()=>{const {data}=await sb.from('comments').select('*,profiles(username,avatar_url)').eq('post_id',id).order('created_at');setC(data||[])},[id]);useEffect(()=>{load()},[load])
 const add=async e=>{e.preventDefault();if(!t.trim())return;const {error}=await sb.from('comments').insert({post_id:id,user_id:me.id,body:t});if(error)return say(error.message);setT('');load()}
 return <div className="mt-3 space-y-2">{c.map(x=><div key={x.id} className="text-sm flex gap-2"><Av u={x.profiles} s={24}/><div className="flex-1"><b className="text-white">{x.profiles?.username}</b> {x.body}</div>
 {(me?.id===x.user_id||me?.role==='admin')&&<button className="text-xs text-red-400" onClick={async()=>{await sb.from('comments').delete().eq('id',x.id);load()}}>✕</button>}</div>)}
 {me?<form onSubmit={add} className="flex gap-2"><input className="inp" placeholder="Write a comment…" value={t} onChange={e=>setT(e.target.value)}/><button className="btn">Send</button></form>:<p className="text-xs text-neutral-500">Log in to comment</p>}</div>}

function Card({p,rx,me,go,say,reload,i,open}){const [cm,setCm]=useState(false),[fl,setFl]=useState([])
 const mine=rx.find(r=>r.user_id===me?.id)
 const react=async t=>{if(!me)return say('Log in to react');setFl(f=>[...f,{k:Date.now(),e:RX[t]}]);setTimeout(()=>setFl(f=>f.slice(1)),900)
  if(mine?.type===t)await sb.from('reactions').delete().match({post_id:p.id,user_id:me.id});else await sb.from('reactions').upsert({post_id:p.id,user_id:me.id,type:t});reload()}
 const del=async()=>{if(confirm('Delete this post?')){await sb.from('posts').delete().eq('id',p.id);reload()}}
 const rep=async()=>{if(!me)return say('Log in to report');const {error}=await sb.from('reports').insert({post_id:p.id,user_id:me.id,reason:'Reported'});say(error?error.message:'Reported to admins')}
 return <Fade i={i}><div className="card p-4"><div className="flex items-center gap-2 mb-2 cursor-pointer" onClick={()=>go('profile',p.user_id)}><Av u={p.profiles}/><div><div className="text-white font-semibold leading-tight">{p.profiles?.username}</div><div className="text-xs text-neutral-500">{new Date(p.created_at).toLocaleString()}</div></div></div>
 {p.kind==='paper'&&<div className="mb-2 p-3 rounded-xl bg-[#141414] border border-ac/30"><div className="text-white font-bold">📄 {p.title}</div><div className="text-xs text-neutral-400">by {p.author}</div><div className="mt-2 flex gap-3 text-sm"><a className="lnk" href={p.file_url} target="_blank" rel="noreferrer">View</a><a className="lnk" href={p.file_url} download>Download</a></div></div>}
 {p.body&&<p className="whitespace-pre-wrap mb-2">{p.body}</p>}
 {p.images?.length>0&&<div className={`grid gap-1 mb-2 ${p.images.length>1?'grid-cols-2':''}`}>{p.images.map(u=><img key={u} src={u} loading="lazy" onClick={()=>open(u)} className="rounded-xl w-full h-48 object-cover cursor-zoom-in"/>)}</div>}
 <div className="flex flex-wrap gap-1 relative">{Object.entries(RX).map(([t,e])=>{const n=rx.filter(r=>r.type===t).length;return <motion.button key={t} whileTap={{scale:1.5,rotate:-8}} whileHover={{scale:1.15}} onClick={()=>react(t)} className={`px-2 py-1 rounded-full text-sm border ${mine?.type===t?'border-ac bg-ac/20 shadow-[0_0_10px_#22d3ee88]':'border-[#262626] bg-[#141414]'}`}>{e} <AnimatePresence mode="popLayout"><motion.span key={n} initial={{y:8,opacity:0}} animate={{y:0,opacity:1}} exit={{y:-8,opacity:0}} className="inline-block">{n}</motion.span></AnimatePresence></motion.button>})}
 <AnimatePresence>{fl.map(f=><motion.span key={f.k} initial={{y:0,opacity:1,scale:1}} animate={{y:-70,opacity:0,scale:2}} exit={{opacity:0}} transition={{duration:.9}} className="absolute left-4 -top-2 pointer-events-none text-2xl">{f.e}</motion.span>)}</AnimatePresence></div>
 <div className="flex gap-4 mt-2 text-xs text-neutral-400"><button onClick={()=>setCm(!cm)} className="hover:text-ac">💬 Comments</button><button onClick={rep} className="hover:text-ac">⚑ Report</button>{(me?.id===p.user_id||me?.role==='admin')&&<button onClick={del} className="text-red-400">Delete</button>}</div>
 {cm&&<Comments id={p.id} me={me} say={say}/>}</div></Fade>}

function Posts({kind,uid,me,go,say,open,bump}){const [d,setD]=useState(null)
 const load=useCallback(async()=>{let q=sb.from('posts').select('*,profiles(username,avatar_url)').order('created_at',{ascending:false}).limit(50)
  if(kind==='photo')q=q.eq('kind','photo');if(kind==='paper')q=q.eq('kind','paper');if(uid)q=q.eq('user_id',uid)
  const {data:ps}=await q;const {data:rs}=await sb.from('reactions').select('*').in('post_id',(ps||[]).map(p=>p.id));setD({ps:ps||[],rs:rs||[]})},[kind,uid])
 useEffect(()=>{setD(null);load()},[load,bump])
 if(!d)return <div className="space-y-3">{[1,2,3].map(i=><div key={i} className="sk"/>)}</div>
 if(!d.ps.length)return <p className="text-center text-neutral-500 py-10">Nothing here yet.</p>
 return <div className="space-y-4">{d.ps.map((p,i)=><Card key={p.id} i={i} p={p} rx={d.rs.filter(r=>r.post_id===p.id)} me={me} go={go} say={say} reload={load} open={open}/>)}</div>}

function Composer({me,say,done}){const [m,setM]=useState('text'),[b,setB]=useState(''),[ti,setTi]=useState(''),[au,setAu]=useState(''),[fs,setFs]=useState([]),[busy,setBusy]=useState(false)
 const go=async e=>{e.preventDefault();setBusy(true);try{let row={user_id:me.id,kind:m,body:b}
  if(m==='photo'){if(!fs.length)throw Error('Pick photos');row.images=await Promise.all([...fs].map(f=>up(me.id,f)))}
  if(m==='paper'){if(!fs[0])throw Error('Pick a PDF');row={...row,title:ti,author:au,file_url:await up(me.id,fs[0],true)}}
  if(m==='text'&&!b.trim())throw Error('Write something')
  const {error}=await sb.from('posts').insert(row);if(error)throw error;setB('');setTi('');setAu('');setFs([]);done()}catch(x){say(x.message)}setBusy(false)}
 return <form onSubmit={go} className="card p-4 space-y-2 hover:transform-none"><div className="flex gap-2">{[['text','✍️ Text'],['photo','📷 Photos'],['paper','📄 Paper']].map(([k,l])=><button type="button" key={k} onClick={()=>{setM(k);setFs([])}} className={`btn ${m!==k?'ghost':''}`}>{l}</button>)}</div>
 {m==='paper'&&<><input className="inp" placeholder="Paper title" required value={ti} onChange={e=>setTi(e.target.value)}/><input className="inp" placeholder="Author" required value={au} onChange={e=>setAu(e.target.value)}/></>}
 <textarea className="inp" rows={3} placeholder={m==='paper'?'Description':"What's on your mind?"} value={b} onChange={e=>setB(e.target.value)}/>
 {m!=='text'&&<input type="file" multiple={m==='photo'} accept={m==='photo'?'image/jpeg,image/png,image/webp':'application/pdf'} onChange={e=>setFs(e.target.files)} className="text-sm"/>}
 <button className="btn" disabled={busy}>{busy?'Posting…':'Post'}</button></form>}

function Home({me,go,say,open}){const [tab,setTab]=useState('all'),[bump,setBump]=useState(0)
 return <div>
 <div className="relative overflow-hidden rounded-3xl border border-[#1f1f1f] mb-6 text-center py-10"><Stars/><div className="relative"><div className="flex justify-center"><Disc s={130}/></div><motion.h1 initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className="text-4xl font-black text-white mt-3" style={{textShadow:'0 0 20px #22d3ee'}}>Flat Earth</motion.h1><p className="text-neutral-400 mt-1 px-4">A community to explore, question and discuss.</p>{!me&&<button className="btn mt-4" onClick={()=>go('auth')}>Join the community</button>}</div></div>
 {me&&<div className="mb-5"><Composer me={me} say={say} done={()=>setBump(b=>b+1)}/></div>}
 <div className="flex gap-2 mb-4">{[['all','All'],['photo','Photos'],['paper','Papers']].map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={`btn ${tab!==k?'ghost':''}`}>{l}</button>)}</div>
 <Posts kind={tab} me={me} go={go} say={say} open={open} bump={bump}/></div>}

function Papers({me,go,say,open}){const [q,setQ]=useState(''),[ps,setPs]=useState(null)
 useEffect(()=>{sb.from('posts').select('*,profiles(username)').eq('kind','paper').order('created_at',{ascending:false}).then(({data})=>setPs(data||[]))},[])
 const L=(ps||[]).filter(p=>(p.title+p.author+p.body).toLowerCase().includes(q.toLowerCase()))
 return <div><h2 className="text-2xl font-bold text-white mb-3">Papers library</h2><input className="inp mb-4" placeholder="Search title, author, description…" value={q} onChange={e=>setQ(e.target.value)}/>
 {!ps?<div className="sk"/>:L.map((p,i)=><Fade key={p.id} i={i}><div className="card p-4 mb-3"><div className="text-white font-bold">📄 {p.title}</div><div className="text-xs text-neutral-400">by {p.author} · uploaded by {p.profiles?.username}</div><p className="text-sm my-2">{p.body}</p><a className="lnk mr-4" href={p.file_url} target="_blank" rel="noreferrer">View</a><a className="lnk" href={p.file_url} download>Download</a></div></Fade>)}</div>}

function Gallery({open}){const [im,setIm]=useState(null)
 useEffect(()=>{sb.from('posts').select('images').eq('kind','photo').order('created_at',{ascending:false}).limit(60).then(({data})=>setIm((data||[]).flatMap(d=>d.images)))},[])
 return <div><h2 className="text-2xl font-bold text-white mb-3">Gallery</h2>{!im?<div className="sk"/>:<div className="grid grid-cols-2 md:grid-cols-3 gap-2">{im.map(u=><motion.img layoutId={u} key={u} src={u} loading="lazy" whileHover={{scale:1.03}} onClick={()=>open(u)} className="rounded-xl aspect-square object-cover cursor-zoom-in border border-[#1f1f1f]"/>)}</div>}</div>}

function Profile({id,me,go,say,open,refresh}){const [u,setU]=useState(null),[ed,setEd]=useState(false),[f,setF]=useState({}),[av,setAv]=useState()
 const load=useCallback(()=>sb.from('profiles').select('*').eq('id',id).single().then(({data})=>{setU(data);setF({username:data?.username,bio:data?.bio})}),[id]);useEffect(()=>{load()},[load])
 const save=async e=>{e.preventDefault();try{const r={username:f.username,bio:f.bio};if(av)r.avatar_url=await up(me.id,av);const {error}=await sb.from('profiles').update(r).eq('id',me.id);if(error)throw error;setEd(false);load();refresh()}catch(x){say(x.message)}}
 if(!u)return <div className="sk"/>
 return <div><div className="card p-5 text-center mb-5 hover:transform-none"><div className="flex justify-center"><Av u={u} s={96}/></div><h2 className="text-2xl font-bold text-white mt-2">{u.username}{u.role==='admin'&&<span className="text-xs text-ac ml-2">ADMIN</span>}</h2><p className="text-neutral-400 my-1">{u.bio||'No bio yet.'}</p><p className="text-xs text-neutral-500">Joined {new Date(u.created_at).toLocaleDateString()}</p>
 {me?.id===id&&!ed&&<button className="btn mt-3" onClick={()=>setEd(true)}>Edit profile</button>}
 {ed&&<form onSubmit={save} className="space-y-2 mt-3 text-left"><input className="inp" value={f.username} minLength={3} onChange={e=>setF({...f,username:e.target.value})}/><textarea className="inp" rows={3} maxLength={200} value={f.bio} onChange={e=>setF({...f,bio:e.target.value})}/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setAv(e.target.files[0])} className="text-sm"/><button className="btn">Save</button></form>}</div>
 <h3 className="text-white font-bold mb-3">Posts</h3><Posts uid={id} me={me} go={go} say={say} open={open}/></div>}

function Admin({say,go}){const [r,setR]=useState([]),[us,setUs]=useState([])
 const load=async()=>{setR((await sb.from('reports').select('*,posts(*),profiles(username)')).data||[]);setUs((await sb.from('profiles').select('*').order('created_at')).data||[])};useEffect(()=>{load()},[])
 return <div className="space-y-5"><h2 className="text-2xl font-bold text-white">Admin</h2><div><h3 className="text-white mb-2">Reported posts ({r.length})</h3>{r.map(x=><div key={x.id} className="card p-3 mb-2 text-sm"><p>{x.posts?.title||x.posts?.body||'(media post)'}</p><p className="text-xs text-neutral-500">reported by {x.profiles?.username}</p><div className="flex gap-3 mt-2"><button className="text-red-400" onClick={async()=>{await sb.from('posts').delete().eq('id',x.post_id);load()}}>Delete post</button><button className="text-ac" onClick={async()=>{await sb.from('reports').delete().eq('id',x.id);load()}}>Dismiss</button></div></div>)}</div>
 <div><h3 className="text-white mb-2">Users</h3>{us.map(u=><div key={u.id} className="card p-3 mb-2 flex justify-between items-center text-sm"><button className="lnk" onClick={()=>go('profile',u.id)}>{u.username}</button>{u.role!=='admin'&&<button className="text-red-400" onClick={async()=>{if(!confirm('Remove user and all their content?'))return;const {error}=await sb.rpc('admin_remove_user',{uid:u.id});say(error?error.message:'User removed');load()}}>Remove</button>}</div>)}</div></div>}

const About=()=><div className="card p-5 space-y-3 hover:transform-none"><div className="flex justify-center"><Disc s={90}/></div><h2 className="text-2xl font-bold text-white text-center">About Flat Earth</h2><p>Flat Earth is an open community platform for people curious about flat earth ideas. Share photos, upload papers, react and discuss — respectfully.</p><p>Be kind, stay on topic, and back up claims with sources. Admins can remove posts, comments and users who break these rules.</p><p className="text-ac">Owned &amp; created by kaitho.</p></div>

export default function App(){
 const [me,setMe]=useState(null),[pg,setPg]=useState({n:'home'}),[toast,setToast]=useState(''),[lb,setLb]=useState(null)
 const loadMe=async s=>{if(!s)return setMe(null);const {data}=await sb.from('profiles').select('*').eq('id',s.user.id).single();setMe(data)}
 useEffect(()=>{sb.auth.getSession().then(({data})=>loadMe(data.session));const {data:l}=sb.auth.onAuthStateChange((_,s)=>loadMe(s));return()=>l.subscription.unsubscribe()},[])
 useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(''),2800);return()=>clearTimeout(t)}},[toast])
 const go=(n,id)=>{setPg({n,id});scrollTo(0,0)},say=setToast,P={me,go,say,open:setLb}
 const nav=[['home','Home'],['papers','Papers'],['gallery','Gallery'],['about','About']]
 return <MotionConfig reducedMotion="user"><div className="min-h-screen pb-16">
 <header className="sticky top-0 z-30 bg-black/80 backdrop-blur border-b border-[#1a1a1a]"><div className="max-w-2xl mx-auto px-3 py-2 flex items-center gap-2"><button onClick={()=>go('home')} className="flex items-center gap-2 text-white font-black"><Disc s={32}/>Flat Earth</button><div className="flex-1"/>
 {me?<><button onClick={()=>go('profile',me.id)} className="flex items-center gap-1"><Av u={me} s={28}/></button>{me.role==='admin'&&<button className="text-xs text-ac" onClick={()=>go('admin')}>Admin</button>}<button className="text-xs text-neutral-400" onClick={()=>sb.auth.signOut()}>Log out</button></>:<button className="btn text-sm" onClick={()=>go('auth')}>Log in</button>}</div>
 <nav className="max-w-2xl mx-auto px-3 pb-2 flex gap-4 text-sm">{nav.map(([k,l])=><button key={k} onClick={()=>go(k)} className={pg.n===k?'text-ac':'text-neutral-400'}>{l}</button>)}</nav></header>
 <main className="max-w-2xl mx-auto px-3 py-5"><AnimatePresence mode="wait"><motion.div key={pg.n+(pg.id||'')} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2}}>
 {pg.n==='home'&&<Home {...P}/>}{pg.n==='auth'&&<Auth go={go} say={say}/>}{pg.n==='papers'&&<Papers {...P}/>}{pg.n==='gallery'&&<Gallery open={setLb}/>}{pg.n==='about'&&<About/>}
 {pg.n==='profile'&&<Profile id={pg.id} {...P} refresh={()=>sb.auth.getSession().then(({data})=>loadMe(data.session))}/>}{pg.n==='admin'&&(me?.role==='admin'?<Admin say={say} go={go}/>:<p>Admins only.</p>)}
 </motion.div></AnimatePresence></main>
 <footer className="text-center text-xs text-neutral-600">© {new Date().getFullYear()} Flat Earth — owned by kaitho</footer>
 <AnimatePresence>{lb&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setLb(null)} className="fixed inset-0 z-50 bg-black/95 grid place-items-center p-4"><motion.img layoutId={lb} src={lb} initial={{scale:.7}} animate={{scale:1}} className="max-h-[90vh] max-w-full rounded-xl shadow-[0_0_40px_#22d3ee44]"/></motion.div>}</AnimatePresence>
 <AnimatePresence>{toast&&<motion.div initial={{y:40,opacity:0}} animate={{y:0,opacity:1}} exit={{opacity:0}} className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 card px-4 py-2 text-sm">{toast}</motion.div>}</AnimatePresence>
 </div></MotionConfig>}
