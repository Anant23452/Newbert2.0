import {useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {Flame, Github, Code2, Crown, Trophy} from "lucide-react";
import useAuth from "../hook/useAuth";
import API from "../Services/api";
import "../student.css";

const sections = [
  ["streak","Most active students","days",Flame],
  ["github","GitHub","commits",Github],
  ["leetcode","LeetCode","unique problems",Code2]
];
function Student({row}) {
  return <Link to={'/profile/'+row.id}>{row.name}{row.me && ' (You)'}</Link>;
}
export default function LeaderboardMetrics(){
  const {profile,loading,syncProfile}=useAuth();
  const [period,setPeriod]=useState("week");
  const [board,setBoard]=useState(null);
  const [error,setError]=useState("");
  const [revision,reload]=useState(0);
  const [busy,setBusy]=useState(false);
  const owner=profile?.userId;
  useEffect(()=>{
    if(!owner) return;
    const abort=new AbortController();
    setBoard(null);setError("");
    API.get("/leaderboard",{params:{view:"college-top",period},signal:abort.signal})
      .then(({data})=>{if(!abort.signal.aborted)setBoard(data)})
      .catch(()=>{if(!abort.signal.aborted)setError("Rankings unavailable. Please retry.")});
    return ()=>abort.abort();
  },[period,owner,revision,profile?.collegeId,profile?.lastSyncedAt]);
  async function refresh(){
    setBusy(true);
    try{ await syncProfile(['github','leetcode'].filter(k=>profile.connections?.[k]?.connected));reload(n=>n+1) }
    catch{setError("Sync failed. Showing saved activity.")}
    finally{setBusy(false)}
  }
  if(!profile)return <main className="nb">{loading?'Loading…':<Link to="/">Sign in to see your college rankings →</Link>}</main>;
  return <main className="nb nb-board">
    <div className="nb-row"><div><h1>College leaderboard</h1><p>{profile.college || 'Choose your college in Profile'}</p></div>
    <div className="nb-row"><select aria-label="Ranking period" value={period} onChange={e=>setPeriod(e.target.value)}>
    <option value="today">Today</option><option value="week">This week</option><option value="month">This month</option><option value="year">This year</option></select>
    {['github','leetcode'].some(k=>profile.connections?.[k]?.connected)&&<button onClick={refresh} disabled={busy}>{busy?'Syncing…':'Sync activity'}</button>}</div></div>
    {error&&<p role="alert">{error} <button onClick={()=>reload(n=>n+1)}>Retry</button></p>}
    {!board&&!error&&<p role="status">Loading activity…</p>}
    {board&&<>
      <small>{board.start} – {board.end} · IST · Public participants · Ties use stable account order</small>
      <section className="nb-box"><h2><Trophy/> Streak podium</h2>
      <p>{period==='today'?'Active today · one day maximum':'Longest run of consecutive active days in this period'}</p>
      <div className="nb-podium">{[2,1,3].map(place=>{
        const row=board.streak[place-1];
        return <div key={place} className={'nb-place p'+place}>
          {place===1&&<Crown size={33}/>}
          <div className="nb-avatar">{row?.name?.slice(0,1).toUpperCase()||'–'}</div>
          <div className="nb-medal"><strong>#{place}</strong>
          {row?<><Student row={row}/><span>{row.score} {row.score===1?'day':'days'}</span></>:<small>Open</small>}</div>
        </div>
      })}</div></section>
      {sections.map(([key,title,unit,Icon])=><section key={key} className="nb-box">
        <div className="nb-row"><h2><Icon/>{title}</h2><small>Top 10 · {unit}</small></div>
        {key==='leetcode'&&<p>Distinct accepted problems with recorded IDs.</p>}
        {board[key].map(row=><div className={'nb-rank '+(row.me?'nb-active':'')} key={row.id}>
          <b>#{row.rank}</b><Student row={row}/><strong>{row.score}</strong></div>)}
        {!board[key].length&&<p>No eligible activity recorded for this period.</p>}
      </section>)}
    </>}
  </main>
}