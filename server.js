const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const PORT = process.env.PORT || 3000;
const TEACHER_PIN = process.env.TEACHER_PIN || "215246";
const rooms = new Map();

const questions = [
 {level:"easy",q:"โยนเหรียญ 1 เหรียญ 1 ครั้ง ปริภูมิตัวอย่างคือข้อใด",o:["{หัว, ก้อย}","{หัว}","{ก้อย}","{1,2}"],a:0,e:"ผลลัพธ์ที่เป็นไปได้มี 2 แบบ คือหัวและก้อย"},
 {level:"easy",q:"ทอดลูกเต๋ามาตรฐาน 1 ลูก จำนวนสมาชิกของปริภูมิตัวอย่างเท่ากับเท่าใด",o:["4","5","6","8"],a:2,e:"ผลลัพธ์คือ 1, 2, 3, 4, 5 และ 6 รวม 6 ผลลัพธ์"},
 {level:"easy",q:"เหตุการณ์ที่ได้แต้มเป็นจำนวนคู่จากการทอดลูกเต๋า คือข้อใด",o:["{1,3,5}","{2,4,6}","{1,2,3}","{4,5,6}"],a:1,e:"จำนวนคู่บนลูกเต๋าคือ 2, 4 และ 6"},
 {level:"easy",q:"ความน่าจะเป็นของเหตุการณ์ที่แน่นอนมีค่าเท่าใด",o:["0","1/2","1","2"],a:2,e:"เหตุการณ์ที่แน่นอนเกิดขึ้นเสมอ จึงมีความน่าจะเป็นเท่ากับ 1"},
 {level:"easy",q:"ความน่าจะเป็นของเหตุการณ์ที่เป็นไปไม่ได้มีค่าเท่าใด",o:["0","1/4","1/2","1"],a:0,e:"เหตุการณ์ที่เป็นไปไม่ได้มีความน่าจะเป็นเท่ากับ 0"},
 {level:"easy",q:"สุ่มหยิบลูกบอล 1 ลูกจากถุงที่มีลูกบอลสีแดงทั้งหมด โอกาสได้สีแดงเป็นเท่าใด",o:["0","1/4","1/2","1"],a:3,e:"ลูกบอลทุกลูกเป็นสีแดง จึงได้สีแดงแน่นอน"},
 {level:"hard",q:"ทอดลูกเต๋า 1 ลูก จงหาความน่าจะเป็นที่จะได้แต้มมากกว่า 4",o:["1/6","1/3","1/2","2/3"],a:1,e:"ผลที่ต้องการคือ {5,6} มี 2 ผล จากทั้งหมด 6 ผล จึงได้ 2/6 = 1/3"},
 {level:"hard",q:"โยนเหรียญ 2 เหรียญพร้อมกัน ความน่าจะเป็นที่จะออกหัว 1 เหรียญพอดีเท่ากับเท่าใด",o:["1/4","1/2","3/4","1"],a:1,e:"ปริภูมิตัวอย่าง {HH, HT, TH, TT}; เหตุการณ์คือ {HT, TH} ได้ 2/4 = 1/2"},
 {level:"hard",q:"ทอดลูกเต๋า 2 ลูกพร้อมกัน ความน่าจะเป็นที่ผลรวมแต้มเท่ากับ 7 คือเท่าใด",o:["1/12","1/9","1/6","1/3"],a:2,e:"คู่ลำดับที่รวมได้ 7 มี 6 คู่ จาก 36 คู่ จึงได้ 6/36 = 1/6"},
 {level:"hard",q:"ถุงมีลูกบอลแดง 3 ลูก น้ำเงิน 2 ลูก สุ่มหยิบ 1 ลูก ความน่าจะเป็นที่จะไม่ได้น้ำเงินเท่ากับเท่าใด",o:["2/5","3/5","1/2","4/5"],a:1,e:"ไม่ได้น้ำเงินหมายถึงได้แดง มี 3 จาก 5 ลูก จึงเป็น 3/5"},
 {level:"hard",q:"กำหนด P(A)=0.35 ความน่าจะเป็นของเหตุการณ์ตรงข้าม A เท่ากับเท่าใด",o:["0.25","0.35","0.55","0.65"],a:3,e:"P(A') = 1 − P(A) = 1 − 0.35 = 0.65"},
 {level:"hard",q:"เหตุการณ์ A มีผลลัพธ์ที่สนใจ 5 แบบ จากปริภูมิตัวอย่าง 20 แบบ โดยทุกผลลัพธ์มีโอกาสเท่ากัน P(A) เท่ากับเท่าใด",o:["1/5","1/4","1/3","1/2"],a:1,e:"P(A)=n(A)/n(S)=5/20=1/4"},
 {level:"easy",q:"ค่าความน่าจะเป็นต้องอยู่ในช่วงใด",o:["−1 ถึง 1","0 ถึง 1","0 ถึง 100","1 ถึง 2"],a:1,e:"ความน่าจะเป็นทุกเหตุการณ์อยู่ระหว่าง 0 และ 1"},
 {level:"hard",q:"ถ้า P(A)=0.72 ข้อใดถูกต้องเกี่ยวกับ P(A')",o:["0.18","0.28","0.72","1.72"],a:1,e:"เหตุการณ์ตรงข้ามมีความน่าจะเป็น 1 − 0.72 = 0.28"},
 {level:"easy",q:"โยนเหรียญ 1 ครั้ง เหตุการณ์ได้หัวและก้อยพร้อมกันเป็นอย่างไร",o:["เหตุการณ์แน่นอน","เหตุการณ์สุ่ม","เหตุการณ์เป็นไปไม่ได้","เหตุการณ์ตรงข้าม"],a:2,e:"การโยนเหรียญครั้งเดียวไม่อาจออกหัวและก้อยพร้อมกันได้"},
 {level:"hard",q:"กล่องมีบัตรเลข 1 ถึง 10 สุ่ม 1 ใบ ความน่าจะเป็นที่จะได้เลขเฉพาะเท่ากับเท่าใด",o:["1/5","2/5","1/2","3/5"],a:1,e:"จำนวนเฉพาะคือ 2,3,5,7 มี 4 จำนวน จาก 10 จำนวน ได้ 4/10=2/5"},
 {level:"easy",q:"การทดลองสุ่มหมายถึงข้อใด",o:["รู้ผลล่วงหน้าแน่นอน","ทำซ้ำได้แต่ไม่ทราบผลล่วงหน้าแน่นอน","ไม่มีผลลัพธ์","มีผลลัพธ์เดียวเสมอ"],a:1,e:"เป็นการทดลองที่ทำซ้ำได้ แต่ไม่สามารถบอกผลลัพธ์ล่วงหน้าได้แน่นอน"},
 {level:"hard",q:"สุ่มเลือกวัน 1 วันจาก 7 วัน ความน่าจะเป็นที่จะได้วันหยุดเสาร์หรืออาทิตย์เท่ากับเท่าใด",o:["1/7","2/7","5/7","1/2"],a:1,e:"มีวันเสาร์และอาทิตย์ 2 วัน จาก 7 วัน จึงเป็น 2/7"},
 {level:"easy",q:"ถ้า P(A)=0 เหตุการณ์ A เป็นเหตุการณ์ประเภทใด",o:["แน่นอน","เป็นไปไม่ได้","มีโอกาสครึ่งหนึ่ง","ตรงข้าม"],a:1,e:"ความน่าจะเป็น 0 หมายถึงเหตุการณ์เป็นไปไม่ได้"},
 {level:"hard",q:"สุ่มหยิบไพ่ 1 ใบจากไพ่ 52 ใบ ความน่าจะเป็นที่จะได้ไพ่โพแดงเท่ากับเท่าใด",o:["1/2","1/4","1/13","4/13"],a:1,e:"ไพ่โพแดงมี 13 ใบ จาก 52 ใบ จึงเป็น 13/52=1/4"}
];

function code(){ return String(Math.floor(100000+Math.random()*900000)); }

function publicRoom(r, player=null){
 const q = player && r.status === "running" ? r.deck[player.questionIndex] : null;
 return {
  code:r.code,status:r.status,endsAt:r.endsAt,
  players:[...r.players.values()].map(p=>({id:p.id,name:p.name,score:p.score,correct:p.correct,wrong:p.wrong,stolen:p.stolen,completed:p.questionIndex>=r.deck.length})),
  question:q?{id:`${player.id}-${player.questionIndex}`,level:q.level,q:q.q,o:q.o}:null,
  answered:!!(player && player.answered),
  questionNumber:player ? Math.min(player.questionIndex+1,r.deck.length) : 0,
  totalQuestions:r.deck.length,
  completed:!!(player && player.questionIndex>=r.deck.length),
  remainingMs:r.endsAt?Math.max(0,r.endsAt-Date.now()):null
 };
}
function broadcast(r){
 io.to(r.teacher).emit("state",publicRoom(r));
 for(const p of r.players.values()) io.to(p.id).emit("state",publicRoom(r,p));
}
function stop(r){
 if(r.timer) clearTimeout(r.timer);
 r.status="finished";r.endsAt=null;
 broadcast(r);
 io.to(r.code).emit("finished",{ranking:[...r.players.values()].sort((a,b)=>b.score-a.score).map((p,i)=>({...p,rank:i+1}))});
}
io.on("connection",s=>{
 s.on("teacher:create",({pin,duration,questionCount},cb)=>{
  if(pin!==TEACHER_PIN)return cb({ok:false,error:"รหัสครูไม่ถูกต้อง"});
  let c=code();while(rooms.has(c))c=code();
  const count=Math.max(5,Math.min(questions.length,Number(questionCount)||12));
  const deck=[...questions].sort(()=>Math.random()-.5).slice(0,count);
  const r={code:c,status:"waiting",duration:Math.max(1,Math.min(90,Number(duration)||15))*60,players:new Map(),deck,endsAt:null,timer:null,teacher:s.id};
  rooms.set(c,r);s.join(c);s.data.room=c;s.data.role="teacher";
  cb({ok:true,code:c});broadcast(r);
 });
 s.on("student:join",({code:c,name},cb)=>{
  const r=rooms.get(String(c||"").trim());
  if(!r||r.status!=="waiting")return cb({ok:false,error:"ไม่พบห้อง หรือครูยังไม่เปิดรับผู้เล่น"});
  const clean=String(name||"").trim().slice(0,24);
  if(!clean)return cb({ok:false,error:"กรุณากรอกชื่อ"});
  if([...r.players.values()].some(p=>p.name.toLowerCase()===clean.toLowerCase()))return cb({ok:false,error:"ชื่อนี้เข้าร่วมแล้ว"});
  const p={id:s.id,name:clean,score:0,correct:0,wrong:0,stolen:0,questionIndex:0,questionStartedAt:null,answered:false};
  r.players.set(s.id,p);s.join(r.code);s.data.room=r.code;s.data.role="student";
  cb({ok:true,code:r.code});broadcast(r);
 });
 s.on("teacher:start",({code:c},cb)=>{
  const r=rooms.get(c);if(!r||r.teacher!==s.id)return cb?.({ok:false,error:"ไม่มีสิทธิ์ควบคุมห้อง"});
  if(r.status!=="waiting"||r.players.size<1)return cb?.({ok:false,error:"ต้องมีผู้เล่นอย่างน้อย 1 คน"});
  r.status="running";r.endsAt=Date.now()+r.duration*1000;
  for(const p of r.players.values())p.questionStartedAt=Date.now();
  r.timer=setTimeout(()=>stop(r),r.duration*1000);
  broadcast(r);cb?.({ok:true});
 });
 s.on("student:next",({code:c},cb)=>{
  const r=rooms.get(c),p=r?.players.get(s.id);
  if(!r||r.status!=="running"||!p)return cb?.({ok:false,error:"ไม่พบข้อมูลผู้เล่นหรือการแข่งขันสิ้นสุดแล้ว"});
  if(!p.answered)return cb?.({ok:false,error:"กรุณาตอบคำถามข้อนี้ก่อน"});
  if(p.questionIndex>=r.deck.length-1){
   p.questionIndex=r.deck.length;p.answered=false;p.questionStartedAt=null;
   broadcast(r);return cb?.({ok:true,completed:true});
  }
  p.questionIndex++;p.answered=false;p.questionStartedAt=Date.now();
  broadcast(r);cb?.({ok:true});
 });
 s.on("teacher:stop",({code:c},cb)=>{
  const r=rooms.get(c);if(!r||r.teacher!==s.id)return cb?.({ok:false});
  stop(r);cb?.({ok:true});
 });
 s.on("answer",({code:c,choice,target},cb)=>{
  const r=rooms.get(c),p=r?.players.get(s.id);
  if(!r||r.status!=="running"||!p||p.questionIndex>=r.deck.length)return cb?.({ok:false,error:"ยังไม่อยู่ในช่วงตอบคำถาม"});
  if(p.answered)return cb?.({ok:false,error:"ข้อนี้ตอบไปแล้ว"});
  const q=r.deck[p.questionIndex];
  const elapsed=(Date.now()-(p.questionStartedAt||Date.now()))/1000;
  const correct=Number(choice)===q.a;
  p.answered=true;
  if(correct){
   p.correct++;p.score+=q.level==="easy"?50:100;
   let stolen=0;
   if(q.level==="hard"&&target&&target!==s.id&&elapsed<=20){
    const victim=r.players.get(target);
    if(victim){
     const rate=elapsed<=10?0.5:Math.max(0,0.5*(20-elapsed)/10);
     stolen=Math.min(victim.score,Math.floor(victim.score*rate));
     victim.score-=stolen;p.score+=stolen;p.stolen+=stolen;
    }
   }
   cb?.({ok:true,correct:true,stolen,explain:q.e,elapsed});
  }else{p.wrong++;cb?.({ok:true,correct:false,stolen:0,explain:q.e,elapsed});}
  broadcast(r);
 });
 s.on("disconnect",()=>{
  const c=s.data.room,r=rooms.get(c);
  if(r&&s.data.role==="student"){r.players.delete(s.id);broadcast(r);}
 });
});
server.listen(PORT,()=>console.log(`Probability Arena listening on ${PORT}`));
