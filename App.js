import { useState, useEffect } from "react";

const COLORS = ["#FF6B6B","#FFD93D","#6BCB77","#4D96FF","#FF922B","#CC5DE8","#20C997","#F06595","#74C0FC","#A9E34B"];

function getColor(name, players) {
  const idx = players.indexOf(name);
  return COLORS[idx % COLORS.length];
}

function computeStats(games, players) {
  const wins = {};
  const streaks = {};
  const currentStreaks = {};
  players.forEach(p => { wins[p] = 0; streaks[p] = 0; currentStreaks[p] = 0; });

  games.forEach(g => {
    players.forEach(p => {
      if (g.winner === p) {
        wins[p] = (wins[p] || 0) + 1;
        currentStreaks[p] = (currentStreaks[p] || 0) + 1;
        if (currentStreaks[p] > (streaks[p] || 0)) streaks[p] = currentStreaks[p];
      } else {
        currentStreaks[p] = 0;
      }
    });
  });

  return { wins, streaks, currentStreaks };
}

export default function App() {
  const [players, setPlayers] = useState([]);
  const [games, setGames] = useState([]);
  const [newPlayer, setNewPlayer] = useState("");
  const [gameName, setGameName] = useState("");
  const [winner, setWinner] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [activeTab, setActiveTab] = useState("log");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const p = localStorage.getItem("gnt-players");
      const g = localStorage.getItem("gnt-games");
      if (p) setPlayers(JSON.parse(p));
      if (g) setGames(JSON.parse(g));
    } catch(e) {}
    setLoaded(true);
  }, []);

  function save(newPlayers, newGames) {
    localStorage.setItem("gnt-players", JSON.stringify(newPlayers));
    localStorage.setItem("gnt-games", JSON.stringify(newGames));
  }

  function addPlayer() {
    const name = newPlayer.trim();
    if (!name || players.includes(name)) return;
    const updated = [...players, name];
    setPlayers(updated);
    save(updated, games);
    setNewPlayer("");
  }

  function removePlayer(p) {
    const updated = players.filter(x => x !== p);
    setPlayers(updated);
    save(updated, games);
  }

  function logGame() {
    if (!gameName.trim() || !winner) return;
    const newGame = { id: Date.now(), game: gameName.trim(), winner, date };
    const updated = [...games, newGame];
    setGames(updated);
    save(players, updated);
    setGameName("");
    setWinner("");
    setDate(new Date().toISOString().split("T")[0]);
  }

  function deleteGame(id) {
    const updated = games.filter(g => g.id !== id);
    setGames(updated);
    save(players, updated);
  }

  const stats = computeStats(games, players);
  const sorted = [...players].sort((a,b) => (stats.wins[b]||0) - (stats.wins[a]||0));
  const totalGames = games.length;
  const topWinner = sorted[0];
  const longestStreak = players.reduce((best, p) => (stats.streaks[p]||0) > (stats.streaks[best]||0) ? p : best, players[0] || "");

  if (!loaded) return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh",background:"#0f0e17",color:"#fffffe",fontFamily:"serif",fontSize:20}}>
      Loading...
    </div>
  );

  return (
    <div style={{minHeight:"100vh",minHeight:"100dvh",background:"#0f0e17",fontFamily:"'Georgia', serif",color:"#fffffe",paddingBottom:80}}>
      {/* Header */}
      <div style={{background:"linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%)",padding:"env(safe-area-inset-top, 16px) 24px 20px",borderBottom:"2px solid #e94560",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-40,right:-40,width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,rgba(233,69,96,0.15),transparent)",pointerEvents:"none"}}/>
        <div style={{fontSize:11,letterSpacing:4,color:"#e94560",textTransform:"uppercase",marginBottom:4}}>Family</div>
        <h1 style={{margin:0,fontSize:30,fontWeight:"normal",letterSpacing:-1,lineHeight:1.1}}>
          Game Night <span style={{color:"#e94560",fontStyle:"italic"}}>Hall of Fame</span>
        </h1>
      </div>

      {/* Stats Banner */}
      {players.length > 0 && totalGames > 0 && (
        <div style={{background:"#1a1a2e",borderBottom:"1px solid #222",padding:"12px 20px",display:"flex",gap:24,flexWrap:"wrap",overflowX:"auto"}}>
          <Stat label="Games" value={totalGames} />
          {topWinner && <Stat label="Leader" value={topWinner} color={getColor(topWinner, players)} />}
          {longestStreak && stats.streaks[longestStreak] > 0 && (
            <Stat label="Best Streak" value={`${longestStreak} (${stats.streaks[longestStreak]}🔥)`} color={getColor(longestStreak, players)} />
          )}
        </div>
      )}

      <div style={{padding:"20px 20px 0",maxWidth:600,margin:"0 auto"}}>

        {/* Log Game Tab */}
        {activeTab === "log" && (
          <div>
            <h2 style={{margin:"0 0 16px",fontWeight:"normal",fontSize:20,color:"#a8a8b3"}}>Record a Game</h2>
            {players.length < 2 ? (
              <div style={{padding:24,background:"#1a1a2e",borderRadius:8,border:"1px dashed #333",textAlign:"center",color:"#555"}}>
                Go to <strong style={{color:"#e94560",cursor:"pointer"}} onClick={()=>setActiveTab("players")}>Players</strong> and add at least 2 people first.
              </div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:16}}>
                <Field label="Game Name">
                  <input value={gameName} onChange={e=>setGameName(e.target.value)}
                    placeholder="e.g. Catan, Uno, Chess..." style={inputStyle} />
                </Field>
                <Field label="Winner">
                  <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                    {players.map(p => {
                      const color = getColor(p, players);
                      return (
                        <button key={p} onClick={()=>setWinner(p)} style={{
                          padding:"10px 16px",border:`2px solid ${winner===p ? color : "#333"}`,
                          borderRadius:8,background:winner===p ? color+"22" : "transparent",
                          color:winner===p ? color : "#888",cursor:"pointer",
                          fontFamily:"Georgia,serif",fontSize:15,transition:"all 0.2s",
                          boxShadow:winner===p ? `0 0 12px ${color}44` : "none"
                        }}>{p} {winner===p && "🏆"}</button>
                      );
                    })}
                  </div>
                </Field>
                <Field label="Date">
                  <input type="date" value={date} onChange={e=>setDate(e.target.value)} style={inputStyle} />
                </Field>
                <button onClick={logGame} disabled={!gameName.trim()||!winner} style={{
                  padding:"16px",background:(!gameName.trim()||!winner)?"#222":"#e94560",
                  border:"none",color:"#fff",fontSize:16,letterSpacing:2,textTransform:"uppercase",
                  fontFamily:"Georgia,serif",cursor:(!gameName.trim()||!winner)?"not-allowed":"pointer",
                  borderRadius:8,transition:"all 0.2s",
                  boxShadow:(!gameName.trim()||!winner)?"none":"0 4px 20px rgba(233,69,96,0.4)"
                }}>Log Victory</button>
              </div>
            )}
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === "leaderboard" && (
          <div>
            <h2 style={{margin:"0 0 16px",fontWeight:"normal",fontSize:20,color:"#a8a8b3"}}>Leaderboard</h2>
            {sorted.length === 0 ? <Empty /> : (
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {sorted.map((p,i) => {
                  const wins = stats.wins[p] || 0;
                  const streak = stats.streaks[p] || 0;
                  const curStreak = stats.currentStreaks[p] || 0;
                  const pct = totalGames > 0 ? Math.round((wins/totalGames)*100) : 0;
                  const color = getColor(p, players);
                  return (
                    <div key={p} style={{background:"#1a1a2e",borderRadius:8,padding:"14px 16px",border:`1px solid ${i===0&&wins>0?"#e94560":"#222"}`,position:"relative",overflow:"hidden"}}>
                      {i===0&&wins>0&&<div style={{position:"absolute",top:0,left:0,width:4,height:"100%",background:"#e94560"}}/>}
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginLeft:i===0&&wins>0?8:0}}>
                        <div style={{display:"flex",alignItems:"center",gap:10}}>
                          <span style={{fontSize:18,fontWeight:"bold",color:"#333",width:24}}>{i+1}</span>
                          <div style={{width:8,height:8,borderRadius:"50%",background:color,boxShadow:`0 0 8px ${color}`}}/>
                          <div>
                            <div style={{fontSize:17}}>{p}</div>
                            <div style={{fontSize:11,color:"#555",marginTop:2}}>
                              {curStreak > 1 ? `🔥 On ${curStreak}-game streak` : streak > 0 ? `Best streak: ${streak}` : "No streak yet"}
                            </div>
                          </div>
                        </div>
                        <div style={{textAlign:"right"}}>
                          <div style={{fontSize:26,color,fontStyle:"italic"}}>{wins}</div>
                          <div style={{fontSize:11,color:"#555"}}>{pct}% win rate</div>
                        </div>
                      </div>
                      <div style={{marginTop:10,height:4,background:"#111",borderRadius:2,overflow:"hidden",marginLeft:i===0&&wins>0?8:0}}>
                        <div style={{height:"100%",width:`${pct}%`,background:color,borderRadius:2}}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === "history" && (
          <div>
            <h2 style={{margin:"0 0 16px",fontWeight:"normal",fontSize:20,color:"#a8a8b3"}}>Game History</h2>
            {games.length === 0 ? <Empty msg="No games logged yet." /> : (
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {[...games].reverse().map(g => {
                  const color = getColor(g.winner, players);
                  return (
                    <div key={g.id} style={{background:"#1a1a2e",borderRadius:8,padding:"12px 14px",border:"1px solid #222",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div style={{display:"flex",gap:10,alignItems:"center"}}>
                        <div style={{width:6,height:6,borderRadius:"50%",background:color,flexShrink:0}}/>
                        <div>
                          <div style={{fontSize:15}}>{g.game}</div>
                          <div style={{fontSize:11,color:"#555",marginTop:2}}>{g.date}</div>
                        </div>
                      </div>
                      <div style={{display:"flex",gap:10,alignItems:"center"}}>
                        <div style={{color,fontSize:13}}>🏆 {g.winner}</div>
                        <button onClick={()=>deleteGame(g.id)} style={{
                          background:"transparent",border:"none",color:"#444",cursor:"pointer",fontSize:20,padding:"0 4px",lineHeight:1
                        }}>×</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Players Tab */}
        {activeTab === "players" && (
          <div>
            <h2 style={{margin:"0 0 16px",fontWeight:"normal",fontSize:20,color:"#a8a8b3"}}>Players</h2>
            <div style={{display:"flex",gap:8,marginBottom:16}}>
              <input value={newPlayer} onChange={e=>setNewPlayer(e.target.value)}
                onKeyDown={e=>e.key==="Enter" && addPlayer()}
                placeholder="Add player name..." style={{...inputStyle,flex:1}} />
              <button onClick={addPlayer} style={{
                padding:"10px 18px",background:"#e94560",border:"none",color:"#fff",
                fontFamily:"Georgia,serif",fontSize:15,cursor:"pointer",borderRadius:8,flexShrink:0
              }}>Add</button>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {players.map(p => {
                const color = getColor(p, players);
                return (
                  <div key={p} style={{background:"#1a1a2e",borderRadius:8,padding:"12px 14px",border:"1px solid #222",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{display:"flex",gap:10,alignItems:"center"}}>
                      <div style={{width:10,height:10,borderRadius:"50%",background:color,boxShadow:`0 0 8px ${color}`}}/>
                      <span style={{fontSize:16}}>{p}</span>
                    </div>
                    <button onClick={()=>removePlayer(p)} style={{
                      background:"transparent",border:"1px solid #333",color:"#666",cursor:"pointer",
                      fontSize:12,padding:"5px 12px",borderRadius:4,fontFamily:"Georgia,serif"
                    }}>Remove</button>
                  </div>
                );
              })}
              {players.length === 0 && <div style={{color:"#444",fontStyle:"italic",textAlign:"center",padding:24}}>No players yet. Add some above!</div>}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <div style={{
        position:"fixed",bottom:0,left:0,right:0,
        background:"#1a1a2e",borderTop:"1px solid #222",
        display:"flex",
        paddingBottom:"env(safe-area-inset-bottom, 0px)"
      }}>
        {[
          {id:"log", icon:"✏️", label:"Log"},
          {id:"leaderboard", icon:"🏆", label:"Ranks"},
          {id:"history", icon:"📜", label:"History"},
          {id:"players", icon:"👥", label:"Players"},
        ].map(tab => (
          <button key={tab.id} onClick={()=>setActiveTab(tab.id)} style={{
            flex:1,padding:"12px 4px",border:"none",background:"transparent",
            cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2
          }}>
            <span style={{fontSize:20}}>{tab.icon}</span>
            <span style={{fontSize:10,letterSpacing:1,textTransform:"uppercase",fontFamily:"Georgia,serif",color:activeTab===tab.id?"#e94560":"#555"}}>
              {tab.label}
            </span>
            {activeTab===tab.id && <div style={{width:4,height:4,borderRadius:"50%",background:"#e94560"}}/>}
          </button>
        ))}
      </div>
    </div>
  );
}

function Stat({label,value,color}) {
  return (
    <div style={{flexShrink:0}}>
      <div style={{fontSize:10,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:2}}>{label}</div>
      <div style={{fontSize:16,color:color||"#fffffe"}}>{value}</div>
    </div>
  );
}

function Field({label,children}) {
  return (
    <div>
      <label style={{display:"block",fontSize:11,letterSpacing:2,color:"#555",textTransform:"uppercase",marginBottom:8}}>{label}</label>
      {children}
    </div>
  );
}

function Empty({msg="No data yet."}) {
  return <div style={{padding:32,textAlign:"center",color:"#444",fontStyle:"italic"}}>{msg}</div>;
}

const inputStyle = {
  width:"100%",padding:"12px 14px",background:"#1a1a2e",border:"1px solid #333",
  color:"#fffffe",fontFamily:"Georgia,serif",fontSize:15,borderRadius:8,
  outline:"none",boxSizing:"border-box",WebkitAppearance:"none"
};
