// ===== ข้อมูล (เก็บในเครื่อง) =====
const KEY='kru-data';
const today=()=>new Date().toLocaleDateString('en-CA');
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')};
let S=JSON.parse(localStorage.getItem(KEY)||'null')||{cards:{},days:{},perDay:10,history:[]};
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
const GAPS=[1,3,7,14,30,60]; // ระยะทบทวน (วัน) ตามกล่อง
const $=s=>document.querySelector('#app');

function speak(t,rate=0.8){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=rate;speechSynthesis.speak(u)}
const shuffle=a=>a.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);

// ===== บทเรียนวันนี้: คำครบกำหนดทบทวน + คำใหม่ =====
// จันทร์-ศุกร์ = คำใหม่, เสาร์ = ฝึกอ่าน, อาทิตย์ = สอบทบทวนทั้งสัปดาห์
function dayMode(){const d=new Date().getDay();return d===6?'read':d===0?'review':'learn'}
function weekIds(){const from=addDays(today(),-7);return Object.entries(S.cards).filter(([,c])=>!c.added||c.added>=from).map(([id])=>+id)}
function todayPlan(){
  const t=today();
  if(S.days[t]) return S.days[t];
  const mode=dayMode();
  let due=Object.entries(S.cards).filter(([,c])=>c.due<=t).map(([id])=>+id);
  let fresh=[];
  if(mode==='learn') fresh=WORDS.filter(w=>!S.cards[w.id]).slice(0,S.perDay).map(w=>w.id);
  if(mode==='review') due=[...new Set([...weekIds(),...due])];
  if(mode==='read') due=due.slice(0,20);
  S.days[t]={mode,fresh,due,learned:mode!=='learn',quizDone:false,score:null,readDone:false};save();
  return S.days[t];
}

function level(){const h=S.history.slice(-7);if(!h.length)return 0;return Math.round(h.reduce((a,b)=>a+b,0)/h.length)}

// ===== หน้าแรก =====
function home(){
  const p=todayPlan(),known=Object.keys(S.cards).length,hr=new Date().getHours();
  const avg=level();
  $().innerHTML=`<h1>${hr<12?'อรุณสวัสดิ์ ☀️':hr<17?'สวัสดีตอนบ่าย 🌤':'สวัสดีตอนเย็น 🌙'}</h1>
  <div class="card"><div class="stat"><b>คำที่รู้แล้ว</b><span>${known} / ${WORDS.length}</span></div>
  <div class="bar"><i style="width:${known/WORDS.length*100}%"></i></div>
  <p class="muted">คะแนนเฉลี่ย 7 วัน: ${avg}% · คำใหม่วันละ ${S.perDay} คำ</p></div>
  ${p.mode==='learn'?`<div class="card"><b>🌅 ภารกิจเช้า</b><p class="muted">คำใหม่ ${p.fresh.length} คำ${p.due.length?` + ทบทวน ${p.due.length} คำ`:''}</p>
  <button onclick="learn(0)">${p.learned?'✅ ดูคำศัพท์อีกครั้ง':'เริ่มเรียน'}</button></div>
  <div class="card"><b>🌙 สอบช่วงเย็น</b><p class="muted">${p.quizDone?`ทำแล้ว ได้ ${p.score}%`:'ทดสอบว่าจำได้จริงไหม (แนะนำหลัง 17:00)'}</p>
  <button ${p.learned?'':'class="ghost"'} onclick="quiz()">${p.quizDone?'สอบอีกรอบ':'เริ่มสอบ'}</button></div>`
  :p.mode==='read'?`<div class="card"><b>📖 วันเสาร์: ฝึกอ่านและฟัง</b><p class="muted">อ่านเรื่องที่เรียงจากคำที่เรียนในสัปดาห์นี้ ฟังเสียง แล้วตอบคำถามจับใจความ ${p.readDone?`<br>✅ ทำแล้ว ได้ ${p.score}%`:''}</p>
  <button onclick="reading()">เริ่มอ่าน</button></div>
  ${p.due.length?`<div class="card"><b>🔁 ทบทวนคำที่ถึงรอบ</b><p class="muted">${p.due.length} คำ</p><button class="ghost" onclick="quiz()">ทบทวน</button></div>`:''}`
  :`<div class="card"><b>🏆 วันอาทิตย์: สอบใหญ่ประจำสัปดาห์</b><p class="muted">ทบทวนคำทั้งสัปดาห์ ${p.due.length} คำ${p.quizDone?`<br>✅ ทำแล้ว ได้ ${p.score}%`:''}</p>
  <button class="ghost" onclick="learn(0)">ดูคำศัพท์ก่อนสอบ</button><button onclick="quiz()">${p.quizDone?'สอบอีกรอบ':'เริ่มสอบ'}</button></div>`}
  <div class="card muted" style="font-size:14px">💡 ครูแนะนำ: อ่านออกเสียงตามทุกคำ 3 รอบ และลองแต่งประโยคเกี่ยวกับตัวเองด้วยคำนั้น จะจำได้นานกว่าท่องเฉยๆ</div>`;
}

// ===== โหมดเรียน (การ์ดคำศัพท์) =====
function learn(i){
  const p=todayPlan(),ids=[...p.fresh,...p.due];
  if(!ids.length){$().innerHTML=`<div class="card">${p.mode==='learn'?'🎉 เรียนครบคลังคำแล้ว!':'วันนี้ไม่มีคำให้ทวน 🎉'}</div><button onclick="home()">กลับ</button>`;return}
  if(i>=ids.length){
    p.fresh.forEach(id=>{if(!S.cards[id])S.cards[id]={box:0,due:addDays(today(),1),added:today()}});
    p.learned=true;save();
    $().innerHTML=`<div class="card"><h2>เก่งมาก! 👏</h2><p>เรียนครบ ${ids.length} คำแล้ว</p><p class="muted">ระหว่างวันลองนึกคำเหล่านี้ขณะทำกิจกรรมจริง เช่น ตอนกินกาแฟพูดว่า "coffee" แล้วเย็นนี้มาสอบกัน</p></div><button onclick="home()">กลับหน้าแรก</button>`;return;
  }
  const w=WORDS[ids[i]];
  $().innerHTML=`<p class="muted">คำที่ ${i+1} / ${ids.length} ${p.due.includes(w.id)?'· 🔁 ทบทวน':''}</p>
  <div class="card"><div class="big">${w.w}</div><div class="muted">อ่านว่า: ${w.read}</div>
  <h2>${w.th}</h2><button class="ghost" onclick="speak('${w.w.replace(/'/g,"\\'")}')">🔊 ฟังคำ</button>
  <p><b>${w.ex}</b><br><span class="muted">${w.exTh}</span></p>
  <button class="ghost" onclick="speak(WORDS[${w.id}].ex,0.75)">🔊 ฟังประโยค</button>
  <div class="tip">🧠 ทริคจำ: ${w.tip}</div></div>
  <div class="row">${i>0?`<button class="ghost" onclick="learn(${i-1})">← ก่อนหน้า</button>`:''}<button onclick="learn(${i+1})">ถัดไป →</button></div>
  <button class="ghost" onclick="home()">หน้าแรก</button>`;
  speak(w.w);
}

// ===== โหมดสอบ: 3 แบบหมุนเวียน =====
let Q=[],qi=0,right=0,wrongIds=new Set();
function quiz(){
  const p=todayPlan(),ids=[...new Set([...p.fresh,...p.due])];
  if(!ids.length){home();return}
  Q=shuffle(ids).map((id,k)=>({id,type:['choice','type','listen'][k%3]}));
  qi=0;right=0;wrongIds=new Set();ask();
}
function ask(){
  if(qi>=Q.length)return endQuiz();
  const q=Q[qi],w=WORDS[q.id],head=`<p class="muted">ข้อ ${qi+1} / ${Q.length}</p>`;
  if(q.type==='choice'){
    const opts=shuffle([w,...shuffle(WORDS.filter(x=>x.id!==w.id)).slice(0,3)]);
    $().innerHTML=head+`<div class="card"><p class="muted">คำนี้แปลว่าอะไร?</p><div class="big">${w.w}</div></div>`+
      opts.map(o=>`<button class="ghost" onclick="check(${o.id===w.id},this)">${o.th}</button>`).join('');
    speak(w.w);
  }else{
    const prompt=q.type==='type'?`<p class="muted">พิมพ์คำภาษาอังกฤษของ</p><div class="big">${w.th}</div>`
      :`<p class="muted">ฟังแล้วพิมพ์คำที่ได้ยิน</p><button onclick="speak(WORDS[${w.id}].w)">🔊 ฟังอีกครั้ง</button>`;
    $().innerHTML=head+`<div class="card">${prompt}</div><input id="ans" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="พิมพ์ตรงนี้">
      <button onclick="checkTyped()">ตรวจคำตอบ</button><button class="ghost" onclick="check(false)">ไม่รู้ 🤔</button>`;
    if(q.type==='listen')speak(w.w);
    setTimeout(()=>document.getElementById('ans')?.focus(),100);
  }
}
function checkTyped(){
  const v=document.getElementById('ans').value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
  check(v===WORDS[Q[qi].id].w.toLowerCase());
}
function check(ok){
  const w=WORDS[Q[qi].id];
  if(ok)right++;else wrongIds.add(w.id);
  $().innerHTML=`<div class="card" style="border:3px solid ${ok?'#2f855a':'#c53030'}">
  <h2>${ok?'ถูกต้อง! ✅':'ยังไม่ถูก ❌'}</h2><div class="big">${w.w}</div><p>${w.th} · <span class="muted">${w.read}</span></p>
  ${ok?'':`<div class="tip">🧠 ${w.tip}</div><p class="muted">ไม่เป็นไร คำนี้จะกลับมาให้ทบทวนพรุ่งนี้</p>`}</div>
  <button onclick="qi++;ask()">ข้อต่อไป →</button>`;
  speak(w.w);
}
function endQuiz(){
  const p=todayPlan(),score=Math.round(right/Q.length*100),t=today();
  // อัปเดตกล่องทบทวน (Leitner): ถูก = เลื่อนกล่อง เว้นนานขึ้น, ผิด = กลับกล่องแรก
  Q.forEach(({id})=>{
    const c=S.cards[id]||(S.cards[id]={box:0});
    c.box=wrongIds.has(id)?0:Math.min(c.box+1,GAPS.length-1);
    c.due=addDays(t,GAPS[c.box]);
  });
  if(!p.quizDone){S.history.push(score);p.quizDone=true}
  p.score=score;p.learned=true;
  // ปรับความยากอัตโนมัติ
  let msg='';const avg=level();
  if(S.history.length>=5&&avg>=85&&S.perDay<15){S.perDay+=2;msg=`🚀 คุณเก่งขึ้นมาก! ครูจะเพิ่มคำใหม่เป็นวันละ ${S.perDay} คำ`}
  else if(S.history.length>=3&&avg<60&&S.perDay>6){S.perDay-=2;msg=`🐢 ค่อยเป็นค่อยไปนะ ครูลดคำใหม่เหลือวันละ ${S.perDay} คำ เพื่อให้จำได้แน่น`}
  save();
  $().innerHTML=`<div class="card"><h2>ผลสอบวันนี้</h2><div class="big">${score}%</div><p>ถูก ${right} จาก ${Q.length} ข้อ</p>
  <p>${score>=90?'ยอดเยี่ยม! 🌟':score>=70?'ดีมาก! พรุ่งนี้สู้ต่อ 💪':'ไม่เป็นไร คำที่ผิดจะวนมาให้ทบทวน 📚'}</p>
  ${msg?`<div class="tip">${msg}</div>`:''}</div><button onclick="home()">กลับหน้าแรก</button>`;
}

// ===== วันเสาร์: อ่านจับใจความ =====
let R=[],ri=0,rRight=0;
function reading(){
  const ids=shuffle(weekIds()).slice(0,8);
  if(!ids.length){$().innerHTML=`<div class="card">สัปดาห์นี้ยังไม่มีคำที่เรียน ลองเริ่มเรียนวันจันทร์นะ</div><button onclick="home()">กลับ</button>`;return}
  R=ids;ri=0;rRight=0;
  const story=ids.map(id=>WORDS[id].ex).join(' ');
  $().innerHTML=`<div class="card"><b>📖 อ่านเรื่องนี้</b><p style="font-size:20px;line-height:1.7">${story}</p>
  <button class="ghost" onclick="speak(this.dataset.s,0.75)" data-s="${story.replace(/"/g,'&quot;')}">🔊 ฟังทั้งเรื่อง</button>
  <div class="tip">🧠 เทคนิคจับใจความ: อ่านรอบแรกให้จบโดยไม่หยุดแปล แล้วรอบสองค่อยหาคำที่ไม่รู้ ให้เดาความหมายจากคำรอบข้างก่อน</div></div>
  <button onclick="readQ()">ไปตอบคำถาม →</button><button class="ghost" onclick="home()">หน้าแรก</button>`;
}
function readQ(){
  if(ri>=R.length){
    const p=todayPlan(),score=Math.round(rRight/R.length*100);
    if(!p.readDone){S.history.push(score);p.readDone=true}p.score=score;save();
    $().innerHTML=`<div class="card"><h2>อ่านจับใจความได้ ${score}%</h2><p>${score>=80?'อ่านเข้าใจดีมาก! 📚':'ลองอ่านออกเสียงตามอีกรอบนะ'}</p></div><button onclick="home()">กลับหน้าแรก</button>`;return;
  }
  const w=WORDS[R[ri]],opts=shuffle([w,...shuffle(WORDS.filter(x=>x.id!==w.id)).slice(0,2)]);
  $().innerHTML=`<p class="muted">ข้อ ${ri+1} / ${R.length}</p><div class="card"><p class="muted">ประโยคนี้หมายความว่าอะไร?</p>
  <p style="font-size:20px"><b>${w.ex}</b></p><button class="ghost" onclick="speak(WORDS[${w.id}].ex,0.75)">🔊 ฟัง</button></div>`+
  opts.map(o=>`<button class="ghost" onclick="readAns(${o.id===w.id})">${o.exTh}</button>`).join('');
}
function readAns(ok){
  const w=WORDS[R[ri]];if(ok)rRight++;
  $().innerHTML=`<div class="card" style="border:3px solid ${ok?'#2f855a':'#c53030'}"><h2>${ok?'ถูกต้อง ✅':'ยังไม่ถูก ❌'}</h2>
  <p><b>${w.ex}</b><br>${w.exTh}</p><p class="muted">คำสำคัญ: <b>${w.w}</b> = ${w.th}</p></div><button onclick="ri++;readQ()">ข้อต่อไป →</button>`;
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
home();
