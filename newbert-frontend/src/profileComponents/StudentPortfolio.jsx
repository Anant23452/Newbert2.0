import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Layers, MessagesSquare, Database, Award, Pencil, LogOut, SunMoon } from "lucide-react";
import API from "../Services/api";
import useAuth from "../hook/useAuth";
import FeaturedProjects from "./FeaturedProjects";
import MomentumSection from "./MomentumSection";
import CareerDashboard from "./CareerDashboard";
import "../student.css";

const title = p => p.title || p.name || "Project";
const safe = url => /^https?:\/\//i.test(url || "");
const categories = [
  ["Backend",/node|express|socket|jwt|api|auth|django|spring|flask|graphql/i],
  ["Data",/sql|mongo|redis|database|firebase|mongoose|prisma/i],
  ["Frontend",/react|css|html|javascript|typescript|vue|next|vite|angular/i],
  ["Cloud & AI",/aws|ec2|pm2|nginx|docker|cloud|rag|gemini|qdrant|openai|embedding|llm|ai\b/i],
  ["Other",/.*/]
];
function Skills({profile, projects}){
  const [selected,select]=useState("");
  const skills = new Map();
  function add(raw,project){
    const name = (typeof raw==="string"?raw:raw?.name)?.trim();
    if(!name)return;
    const key=name.toLowerCase();
    if(!skills.has(key))skills.set(key,{key,name,category:categories.find(([,re])=>re.test(name))[0],sources:new Set()});
    if(project)skills.get(key).sources.add(project);
  }
  for(const skill of profile.skills||[])add(skill);
  for(const project of projects)for(const tech of project.confirmedTechnologies?.length?project.confirmedTechnologies:project.technologies||[])add(tech,project);
  const active=skills.get(selected);
  return <section className="nb-box"><h2>My skills</h2>
    <p>{skills.size?"Choose a skill to see its projects.":"Add your first skill in Edit profile, even if you have no projects yet."}</p>
    {categories.map(([label])=>{
      const items=[...skills.values()].filter(s=>s.category===label);
      return items.length>0&&<div className="nb-skills" key={label}><b>{label}</b><div>
        {items.map(s=><button key={s.key} aria-pressed={selected===s.key} onClick={()=>select(selected===s.key?"":s.key)}>{s.name}</button>)}
      </div></div>
    })}
    {active&&<div className="nb-proof" aria-live="polite"><strong>{active.name}</strong>
      {!active.sources.size&&<p>Listed on your profile · No project linked yet.</p>}
      {[...active.sources].map(p=><div key={p.id||title(p)}>{safe(p.repoUrl)?<a href={p.repoUrl} target="_blank" rel="noreferrer">{title(p)} ↗</a>:title(p)} · {p.confirmedTechnologies?.length?"Student confirmed":"Project technology"}</div>)}
    </div>}
  </section>
}

export default function StudentPortfolio({profile,onEdit,onLogout,toggle}){
  const {refreshProfile,syncProfile}=useAuth();
  const [panel,setPanel]=useState("");
  const [rank,setRank]=useState(null);
  const [seniors,setSeniors]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const projects=profile.projectDetails||[];
  const pinned=projects.filter(p=>p.isFeatured);
  const featured=(pinned.length?pinned:projects).slice(0,3);
  const links=[["github","GitHub"],["leetcode","LeetCode"],["linkedin","LinkedIn"]];
  useEffect(()=>{
    const ctl=new AbortController();
    const signal=ctl.signal;
    API.get("/leaderboard",{params:{view:"college-top",period:"week"},signal}).then(({data})=>setRank(data.myRank)).catch(()=>{if(!signal.aborted)setRank(null)});
    API.get("/alumni/closest?limit=10",{signal}).then(({data})=>{
      setSeniors((data.closest||[]).filter(({alumni:a})=>a && !a.isDummyData && !a.isDemo &&
        (profile.collegeId && a.collegeId ? a.collegeId===profile.collegeId : profile.college && (a.collegeName||a.college)===profile.college)).slice(0,2));
    }).catch(()=>{if(!signal.aborted)setSeniors(false)});
    return ()=>ctl.abort();
  },[profile.userId,profile.collegeId,profile.college,profile.targetRole,profile.lastSyncedAt,profile.skills]);
  async function sync(){
    setBusy(true);setMessage("");
    try{await syncProfile(["github","leetcode"].filter(k=>profile.connections?.[k]?.connected))}
    catch{setMessage("Could not sync. Your saved activity is still here.")}
    finally{setBusy(false)}
  }
  if(panel==="settings")return <><button className="nb-back" onClick={()=>setPanel("")}>← My profile</button><CareerDashboard {...{profile,onEdit,onLogout}}/></>;
  const achievements=[
    ...projects.filter(p=>safe(p.liveUrl)).map(p=>"Published link · "+title(p)),
    ...featured.map(p=>"Featured · "+title(p)),
    profile.leetcodeStats?.totalSolved>0&&profile.leetcodeStats.totalSolved+" LeetCode problems solved",
    profile.longestStreak>0&&profile.longestStreak+" day best streak"
  ].filter(Boolean);
  return <main className="nb">
    <section className="nb-box nb-row">
      <div className="nb-avatar">{safe(profile.avatar)?<img src={profile.avatar} alt=""/>:profile.name?.slice(0,1)}</div>
      <div style={{flex:1,minWidth:180}}><h1>{profile.name} <small>Batch {profile.graduationYear}</small></h1>
        <p>{[profile.college,profile.branch].filter(Boolean).join(" · ")}</p><p>{profile.bio}</p>
        <div className="nb-links">{links.map(([key,label])=>safe(profile[key])?<a key={key} href={profile[key]} target="_blank" rel="noreferrer">{label} {key==="linkedin"?"↗":profile.connections?.[key]?.error?"· Retry sync":profile.connections?.[key]?.synced?"✓":"↗"}</a>:<button key={key} onClick={onEdit}>+ {label}</button>)}</div>
      </div>
      <div className="nb-links"><button onClick={onEdit}><Pencil size={15}/> Edit profile</button>
        <button onClick={toggle} aria-label="Change theme"><SunMoon size={17}/></button>
        <button onClick={onLogout} aria-label="Log out"><LogOut size={17}/></button></div>
    </section>
    <section className="nb-box"><div className="nb-row"><h2>Featured projects</h2><button onClick={()=>setPanel(panel==="projects"?"":"projects")}>{panel==="projects"?"Close":"Manage projects"}</button></div>
      <div className="nb-grid">{featured.map((p,i)=>{
        const Icon=[Layers,MessagesSquare,Database][i];
        return <article key={p.id||i}><Icon/><h3>{title(p)}</h3><p>{p.description}</p>
          {safe(p.repoUrl)&&<a href={p.repoUrl} target="_blank" rel="noreferrer">Repository ↗</a>} {safe(p.liveUrl)&&<a href={p.liveUrl} target="_blank" rel="noreferrer">Live ↗</a>}
        </article>
      })}</div>
      {!featured.length&&<p>Pin up to three projects from Manage projects.</p>}
    </section>
    {panel==="projects"&&<FeaturedProjects profile={profile} onEdit={onEdit} onProfileUpdated={()=>refreshProfile().catch(()=>setMessage("Refresh your profile to see changes."))}/>}
    <Skills profile={profile} projects={projects}/>
    <section className="nb-box"><div className="nb-row"><h2>Activity</h2><Link to="/leaderboard">Weekly streak rank {rank?'#'+rank:'—'} →</Link></div>
      <MomentumSection activityCalendar={profile.activityCalendar||[]} lastSyncedAt={profile.lastSyncedAt} currentStreak={profile.currentStreak} longestStreak={profile.longestStreak} ownerName={profile.name} isOwn collegeRank={rank} onRefreshStats={sync} refreshing={busy}/>
      {message&&<p role="alert">{message}</p>}
    </section>
    <section className="nb-box"><h2>Milestones</h2><div className="nb-grid">{achievements.map((a,i)=><article key={i}><Award/>{a}</article>)}</div>
      {!achievements.length&&<p>Your first project or coding streak will appear here.</p>}</section>
    <section className="nb-box"><div className="nb-row"><h2>Seniors from your college</h2><Link to="/alumni-wall">Browse alumni →</Link></div>
      {!seniors?.length&&<p>{seniors===null?"Finding seniors…":seniors===false?"Could not load matches.":"No same-college match among your closest journeys yet."}</p>}
      <div className="nb-grid">{seniors&&seniors.map(({alumni:a,matchedSkills})=><article key={a._id}><h3>{a.name}</h3><p>{[a.placement?.role||a.role,a.placement?.company||a.company].filter(Boolean).join(" · ")}</p>
        <p>{matchedSkills?.slice(0,3).join(" · ")}</p><Link to={'/alumni-wall/'+a._id}>View journey →</Link></article>)}</div>
    </section>
    <button onClick={()=>setPanel("settings")}>Privacy and detailed profile</button>
  </main>
}