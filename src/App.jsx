import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
const URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
const ROOMS = ['General', 'Tech Support'];
const fmtTime = (ts) => new Date(ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export default function App(){
 const [socket,setSocket]=useState(null);
 const [connected,setConnected]=useState(false);
 const [username,setUsername]=useState('');
 const [joined,setJoined]=useState(false);
 const [room,setRoom]=useState('General');
 const [input,setInput]=useState('');
 const [messagesByRoom,setMessagesByRoom]=useState({General:[], 'Tech Support':[]});
 const [typingByRoom,setTypingByRoom]=useState({});
 const typingTimer=useRef(null);
 const roomRef=useRef(room);
 const bottomRef=useRef(null);
 useEffect(()=>{roomRef.current=room;},[room]);
 useEffect(()=>{
  const s=io(URL,{transports:['websocket','polling']});
  setSocket(s);
  s.on('connect',()=>setConnected(true));
  s.on('disconnect',()=>setConnected(false));
  s.on('system_msg',(m)=>setMessagesByRoom((p)=>({...p,[roomRef.current]:[...(p[roomRef.current]||[]),{...m,user:'System',system:true,ts:Date.now()}]})));
  s.on('room_message',({room:r,payload})=>setMessagesByRoom((p)=>({...p,[r]:[...(p[r]||[]),{...payload,ts:payload.ts||Date.now()}]})));
  s.on('typing',({room:r,user})=>setTypingByRoom((p)=>({...p,[r]:Array.from(new Set([...(p[r]||[]),user]))})));
  s.on('stop_typing',({room:r,user})=>setTypingByRoom((p)=>({...p,[r]:(p[r]||[]).filter((u)=>u!==user)})));
  return ()=>{clearTimeout(typingTimer.current);s.off('connect');s.off('disconnect');s.off('system_msg');s.off('room_message');s.off('typing');s.off('stop_typing');s.disconnect();};
 },[]);
 const msgs=messagesByRoom[room]||[];
 useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:'smooth'});},[msgs.length,room]);
 const joinRoom=(e)=>{e.preventDefault();const u=username.trim();if(!u||!socket)return;setJoined(true);socket.emit('join_room',{room,user:u});};
 const switchRoom=(nextRoom)=>{
  if(!socket||nextRoom===room)return;
  socket.emit('leave_room',{room,user:username.trim()});
  setRoom(nextRoom);
  socket.emit('join_room',{room:nextRoom,user:username.trim()});
 };
 const handleTyping=(e)=>{
  const val=e.target.value;
  setInput(val);
  if(!socket||!username.trim())return;
  socket.emit('typing',{room,user:username.trim()});
  clearTimeout(typingTimer.current);
  typingTimer.current=setTimeout(()=>socket.emit('stop_typing',{room,user:username.trim()}),1200);
 };
 const send=(e)=>{
  e.preventDefault();
  const t=input.trim();
  if(!t||!socket)return;
  socket.emit('room_message',{room,payload:{id:Date.now(),user:username.trim(),text:t,ts:Date.now()}});
  socket.emit('stop_typing',{room,user:username.trim()});
  setInput('');
 };
 const pageStyle={minHeight:'100vh',background:'radial-gradient(circle at top,#172554,#090d16 60%)',color:'#e5e7eb',fontFamily:'Inter,system-ui,sans-serif',display:'flex',alignItems:'center',justifyContent:'center',padding:16};
 const cardStyle={width:'100%',maxWidth:860,background:'rgba(15,23,42,0.9)',border:'1px solid rgba(148,163,184,0.18)',borderRadius:16,boxShadow:'0 24px 60px rgba(0,0,0,0.45)',overflow:'hidden'};
 if(!joined){
  return(<div style={pageStyle}><div style={{...cardStyle,maxWidth:440,padding:28}}><div style={{fontSize:12,letterSpacing:1,textTransform:'uppercase',color:'#38bdf8',fontWeight:700,marginBottom:6}}>Prodesk IT · Sprint 12 · Track B</div><h2 style={{margin:'0 0 8px',fontSize:24,color:'#f8fafc'}}>PulseSocket Room</h2><p style={{margin:'0 0 20px',fontSize:14,color:'#94a3b8'}}>Enter your session identity to join real-time channels.</p><form onSubmit={joinRoom} style={{display:'flex',gap:10}}><input value={username} onChange={(e)=>setUsername(e.target.value)} placeholder='e.g. Nakul or Naveen' style={{flex:1,padding:'12px 14px',borderRadius:10,border:'1px solid #334155',background:'#0b1220',color:'#f8fafc',fontSize:14,outline:'none'}}/><button type='submit' style={{padding:'12px 18px',borderRadius:10,border:'none',background:'#0284c7',color:'#fff',fontWeight:600,cursor:'pointer'}}>Join</button></form></div></div>);
 }
 const typers=(typingByRoom[room]||[]).filter((u)=>u!==username.trim());
 return(<div style={pageStyle}><div style={cardStyle}><div style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:12,padding:'16px 20px',borderBottom:'1px solid rgba(148,163,184,0.15)',background:'#0b1220'}}><div><div style={{display:'flex',alignItems:'center',gap:8}}><span style={{width:9,height:9,borderRadius:'50%',background:connected?'#22c55e':'#ef4444',display:'inline-block'}}/><strong style={{fontSize:17,color:'#f8fafc'}}>PulseSocket · {room}</strong></div><div style={{fontSize:12,color:'#94a3b8',marginTop:3}}>Session: <span style={{color:'#e2e8f0',fontWeight:600}}>{username}</span> · {connected?'Live':'Reconnecting'}</div></div><div style={{display:'flex',gap:8}}>{ROOMS.map((r)=>{const active=room===r;return(<button key={r} onClick={()=>switchRoom(r)} style={{padding:'8px 14px',borderRadius:999,border:active?'1px solid #38bdf8':'1px solid #334155',background:active?'rgba(56,189,248,0.18)':'#111827',color:active?'#7dd3fc':'#cbd5e1',fontWeight:active?700:500,fontSize:13,cursor:'pointer'}}>{r}</button>);})}</div></div><div style={{height:380,overflowY:'auto',padding:'18px 20px',display:'flex',flexDirection:'column',gap:10}}>{msgs.length===0&&<div style={{margin:'auto',color:'#64748b',fontSize:14}}>No messages in #{room} yet. Start the conversation.</div>}{msgs.map((m)=>{if(m.system){return(<div key={m.id} style={{alignSelf:'center',fontSize:12,color:'#94a3b8',background:'rgba(30,41,59,0.7)',padding:'4px 12px',borderRadius:999}}>{m.text}</div>);}const mine=m.user===username.trim();return(<div key={m.id} style={{alignSelf:mine?'flex-end':'flex-start',maxWidth:'75%',background:mine?'linear-gradient(135deg,#0284c7,#0369a1)':'#1e293b',color:'#f8fafc',padding:'10px 14px',borderRadius:mine?'14px 14px 4px 14px':'14px 14px 14px 4px',border:'1px solid rgba(255,255,255,0.06)'}}><div style={{fontSize:11,opacity:0.85,marginBottom:3,fontWeight:600}}>[{m.user}] · {fmtTime(m.ts)}</div><div style={{fontSize:14,lineHeight:1.45,wordBreak:'break-word'}}>{m.text}</div></div>);})}<div ref={bottomRef}/></div><div style={{minHeight:24,padding:'0 20px 6px',fontSize:12,fontStyle:'italic',color:'#38bdf8'}}>{typers.length>0?typers.join(', ')+' is typing...':''}</div><form onSubmit={send} style={{display:'flex',gap:10,padding:'12px 16px 16px',borderTop:'1px solid rgba(148,163,184,0.15)',background:'#0b1220'}}><input value={input} onChange={handleTyping} placeholder={'Message #'+room+'...'} style={{flex:1,padding:'12px 14px',borderRadius:10,border:'1px solid #334155',background:'#0f172a',color:'#f8fafc',fontSize:14,outline:'none'}}/><button type='submit' style={{padding:'12px 20px',borderRadius:10,border:'none',background:'#22c55e',color:'#052e16',fontWeight:700,cursor:'pointer'}}>Send</button></form></div></div>);
}
