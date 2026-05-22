const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const querystring = require('querystring');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const sessions = new Map();

function ensureDb(){
  if(!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR,{recursive:true});
  if(!fs.existsSync(DB_FILE)){
    const db = seedDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(db,null,2));
  }
}
function readDb(){ ensureDb(); return JSON.parse(fs.readFileSync(DB_FILE,'utf8')); }
function writeDb(db){ fs.writeFileSync(DB_FILE, JSON.stringify(db,null,2)); }
function seedDb(){
  const libs = [
    ['gerger','Adıyaman Gerger İlçe Halk Kütüphanesi','Gerger'],
    ['kahta','Adıyaman Kahta İlçe Halk Kütüphanesi','Kahta'],
    ['sincik','Adıyaman Sincik İlçe Halk Kütüphanesi','Sincik'],
    ['samsat','Adıyaman Samsat İlçe Halk Kütüphanesi','Samsat'],
    ['celikhan','Adıyaman Çelikhan İlçe Halk Kütüphanesi','Çelikhan']
  ].map((x,i)=>({id:i+1, slug:x[0], name:x[1], city:'Adıyaman', district:x[2], banner:'Kültürel miras kartları ve etkinlik evreni'}));
  const users = [
    {id:1,email:'admin@ktb.gov.tr',password:'123456',role:'SUPER_ADMIN',name:'Süper Admin',tc:'00000000000',points:0,books:0,level:1,libraryId:null},
    {id:2,email:'iladmin@ktb.gov.tr',password:'123456',role:'IL_ADMIN',name:'Adıyaman İl Admin',tc:'11111111111',points:0,books:0,level:1,libraryId:null},
    {id:3,email:'gerger@ktb.gov.tr',password:'123456',role:'LIBRARY_ADMIN',name:'Gerger Admin',tc:'22222222222',points:0,books:0,level:1,libraryId:1},
    {id:4,email:'kahta@ktb.gov.tr',password:'123456',role:'LIBRARY_ADMIN',name:'Kahta Admin',tc:'33333333333',points:0,books:0,level:1,libraryId:2},
    {id:5,email:'sincik@ktb.gov.tr',password:'123456',role:'LIBRARY_ADMIN',name:'Sincik Admin',tc:'44444444444',points:0,books:0,level:1,libraryId:3},
    {id:6,email:'samsat@ktb.gov.tr',password:'123456',role:'LIBRARY_ADMIN',name:'Samsat Admin',tc:'55555555555',points:0,books:0,level:1,libraryId:4},
    {id:7,email:'celikhan@ktb.gov.tr',password:'123456',role:'LIBRARY_ADMIN',name:'Çelikhan Admin',tc:'66666666666',points:0,books:0,level:1,libraryId:5},
    {id:8,email:'zeynep@example.com',password:'123456',role:'USER',name:'Zeynep Kaya',tc:'12345678901',points:1320,books:230,level:8,libraryId:null},
    {id:9,email:'ali@example.com',password:'123456',role:'USER',name:'Ali Demir',tc:'23456789012',points:90,books:12,level:1,libraryId:null},
    {id:10,email:'mehmet@example.com',password:'123456',role:'USER',name:'Mehmet Yıldız',tc:'34567890123',points:430,books:74,level:3,libraryId:null}
  ];
  const cards = [
    ['Kral Samos Kartı',1,'Legendary','Krallık',200,1000,8,'Kommagene’nin stratejik aklını taşıyan kraliyet kartı.','♛'],
    ['Kımıl Dağı Kartı',1,'Epic','Dağ',100,450,4,'Gerger’in sisli dağlarından gelen dayanıklılık gücü.','⛰'],
    ['Nemrut Dağı Kartı',2,'Mythic','Bilgelik',300,1500,10,'Güneşin doğuşunda antik bilgeliği uyandıran efsane kart.','☀'],
    ['Arsemia Kartı',2,'Legendary','Tarih',200,1000,8,'Kayıp yazıtların ve antik yolların muhafızı.','🏛'],
    ['Kahta Kalesi Kartı',2,'Epic','Koruma',150,700,5,'Taş duvarların gözcüsü ve vadinin kalkanı.','🛡'],
    ['Karakuş Tümülüsü Kartı',3,'Epic','Gölge',100,500,5,'Sessiz tümülüsün gölgesinde saklı tarih.','◆'],
    ['Cendere Köprüsü Kartı',3,'Legendary','Koruma',200,900,7,'Zamana direnen taş köprünün koruyucu gücü.','🌉'],
    ['Eski Samsat Kalesi Kartı',4,'Rare','Tarih',50,250,2,'Fırat kıyısındaki eski kalenin hatırası.','🏰'],
    ['Yüzen Adalar Kartı',5,'Rare','Su',50,200,2,'Suyun üstünde gezen doğa sırrı.','💧']
  ].map((c,i)=>({id:i+1,title:c[0],libraryId:c[1],rarity:c[2],element:c[3],requiredBooks:c[4],requiredPoints:c[5],requiredLevel:c[6],lore:c[7],icon:c[8],status:'approved'}));
  return {libraries:libs, users, cards, books:[
    {id:1,libraryId:2,title:'Nemrut ve Kommagene Tarihi',point:50,isSpecial:true},
    {id:2,libraryId:1,title:'Kommagene Krallığı',point:45,isSpecial:true},
    {id:3,libraryId:3,title:'Adıyaman Kültür Atlası',point:30,isSpecial:true},
    {id:4,libraryId:1,title:'Normal Roman',point:10,isSpecial:false}
  ], loans:[], events:[
    {id:1,libraryId:2,title:'65. Kütüphane Haftası Nemrut Atölyesi',date:'2026-03-31',capacity:30,points:100,cardTitle:'65. Kütüphane Haftası Kartı',status:'active'}
  ], applications:[], badges:[]};
}
function parseCookies(req){
  const out={}; (req.headers.cookie||'').split(';').forEach(p=>{const i=p.indexOf('='); if(i>0) out[p.slice(0,i).trim()]=decodeURIComponent(p.slice(i+1));}); return out;
}
function currentUser(req){ const sid=parseCookies(req).sid; return sid && sessions.get(sid); }
function redirect(res, loc){ res.writeHead(302,{Location:loc}); res.end(); }
function send(res, html){ res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}); res.end(layout(html)); }
function escapeHtml(s=''){ return String(s).replace(/[&<>'"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
function levelFromPoints(p){ if(p>=2000)return 12; if(p>=1000)return 8; if(p>=500)return 5; if(p>=250)return 3; if(p>=100)return 2; return 1; }
function libName(db,id){ return (db.libraries.find(l=>l.id===id)||{}).name||'-'; }
function cardHtml(card,user,db){
  const unlocked = user && user.role==='USER' && user.books>=card.requiredBooks && user.points>=card.requiredPoints && user.level>=card.requiredLevel;
  const remainBooks=Math.max(0,card.requiredBooks-(user?.books||0)); const remainPts=Math.max(0,card.requiredPoints-(user?.points||0));
  return `<div class="flip-card ${unlocked?'':'locked'}"><div class="flip-inner"><div class="card-front rarity-${card.rarity.toLowerCase()}"><div class="card-top"><span>${escapeHtml(card.rarity)}</span><span>${escapeHtml(card.element)}</span></div><div class="card-icon">${card.icon}</div><h3>${escapeHtml(card.title)}</h3><p class="lib">${escapeHtml(libName(db,card.libraryId))}</p><p class="lore">${escapeHtml(card.lore)}</p><div class="stats"><b>${card.requiredBooks}</b> kitap <b>${card.requiredPoints}</b> puan</div></div><div class="card-back"><h3>Nasıl Açılır?</h3><p>${escapeHtml(libName(db,card.libraryId))}</p><p>${card.requiredBooks} kitap / ${card.requiredPoints} puan / Level ${card.requiredLevel}</p>${user&&user.role==='USER'?`<p>Kalan: ${remainBooks} kitap, ${remainPts} puan</p>`:'<p>Kullanıcı girişi yaparak ilerlemeni gör.</p>'}</div></div></div>`;
}
function layout(body){ return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Library Legends Türkiye</title><link rel="stylesheet" href="/style.css"></head><body>${body}<script src="/app.js"></script></body></html>`; }
function nav(user){ return `<nav><a href="/">Ana Sayfa</a><a href="/cards">Kartlar</a><a href="/libraries">Kütüphaneler</a><a href="/events">Etkinlikler</a>${user?`<a href="/dashboard">Panel</a><a href="/logout">Çıkış</a>`:`<a href="/login-user">Kullanıcı Girişi</a><a href="/login-library">Kütüphane/Admin Girişi</a>`}</nav>`; }
function loginPage(type,msg=''){
 const userList = type==='user'? 'zeynep@example.com / ali@example.com / mehmet@example.com' : 'admin@ktb.gov.tr / iladmin@ktb.gov.tr / gerger@ktb.gov.tr / kahta@ktb.gov.tr / sincik@ktb.gov.tr / samsat@ktb.gov.tr / celikhan@ktb.gov.tr';
 return `<main class="wrap"><h1>${type==='user'?'Kullanıcı Girişi':'Kütüphane/Admin Girişi'}</h1>${msg?`<div class="alert">${escapeHtml(msg)}</div>`:''}<form method="post" action="/login"><input type="hidden" name="type" value="${type}"><input name="email" type="email" placeholder="E-posta" required><input name="password" type="password" placeholder="Şifre" required><button>Giriş Yap</button></form><div class="demo"><b>Demo:</b><br>${userList}<br><b>Şifre:</b> 123456</div></main>`;
}
function handleGet(req,res,url){
 const db=readDb(); const user=currentUser(req);
 if(url.pathname==='/style.css'){ res.writeHead(200,{'Content-Type':'text/css'}); return res.end(css); }
 if(url.pathname==='/app.js'){ res.writeHead(200,{'Content-Type':'application/javascript'}); return res.end(''); }
 if(url.pathname==='/logout'){ const sid=parseCookies(req).sid; if(sid) sessions.delete(sid); res.writeHead(302,{Location:'/', 'Set-Cookie':'sid=; Max-Age=0; Path=/'}); return res.end(); }
 if(url.pathname==='/login-user') return send(res, nav(user)+loginPage('user'));
 if(url.pathname==='/login-library') return send(res, nav(user)+loginPage('library'));
 if(url.pathname==='/cards') return send(res, nav(user)+`<main class="wrap"><h1>Kart Koleksiyonu</h1><p>Tüm sayfalarda aynı kompakt flip kart boyutu kullanılır.</p><div class="grid">${db.cards.map(c=>cardHtml(c,user,db)).join('')}</div></main>`);
 if(url.pathname==='/libraries') return send(res, nav(user)+`<main class="wrap"><h1>Kütüphaneler</h1><div class="list">${db.libraries.map(l=>`<a class="panel" href="/library/${l.slug}"><h3>${escapeHtml(l.name)}</h3><p>${escapeHtml(l.banner)}</p></a>`).join('')}</div><section class="panel"><h2>Kütüphane Başvurusu</h2><p>Ana sayfadan başvuru alınacak yapı için demo alanı.</p></section></main>`);
 const libMatch=url.pathname.match(/^\/library\/([^/]+)$/); if(libMatch){ const lib=db.libraries.find(l=>l.slug===libMatch[1]); if(!lib) return send(res, nav(user)+'<main class="wrap"><h1>Bulunamadı</h1></main>'); const cards=db.cards.filter(c=>c.libraryId===lib.id); return send(res, nav(user)+`<main class="wrap"><h1>${escapeHtml(lib.name)}</h1><p>${escapeHtml(lib.city)} / ${escapeHtml(lib.district)}</p><h2>Kütüphane Kartları</h2><div class="grid">${cards.map(c=>cardHtml(c,user,db)).join('')}</div></main>`); }
 if(url.pathname==='/events') return send(res, nav(user)+`<main class="wrap"><h1>Etkinlikler</h1>${db.events.map(e=>`<section class="panel"><h2>${escapeHtml(e.title)}</h2><p>${escapeHtml(libName(db,e.libraryId))} • ${escapeHtml(e.date)} • ${e.points} puan</p><p>Özel kart: ${escapeHtml(e.cardTitle)}</p>${user&&user.role==='USER'?`<form method="post" action="/events/apply"><input type="hidden" name="eventId" value="${e.id}"><button>Etkinliğe Başvur</button></form>`:'<p>Başvuru için kullanıcı girişi yap.</p>'}</section>`).join('')}</main>`);
 if(url.pathname==='/dashboard'){
   if(!user) return redirect(res,'/login-user');
   if(user.role==='USER') return send(res, nav(user)+`<main class="wrap"><h1>${escapeHtml(user.name)} Profili</h1><div class="statsbar"><span>${user.books} kitap</span><span>${user.points} puan</span><span>Level ${user.level}</span></div><h2>Koleksiyonum</h2><div class="grid">${db.cards.map(c=>cardHtml(c,user,db)).join('')}</div></main>`);
   const lib = db.libraries.find(l=>l.id===user.libraryId);
   return send(res, nav(user)+`<main class="wrap"><h1>${escapeHtml(user.name)} Paneli</h1><p>${user.role}</p>${lib?`<p>Bağlı kütüphane: ${escapeHtml(lib.name)}</p>`:''}<section class="panel"><h2>TC ile Ödünç Ver</h2><form method="post" action="/loan"><input name="tc" placeholder="Üye TC"><select name="bookId">${db.books.filter(b=>!user.libraryId||b.libraryId===user.libraryId).map(b=>`<option value="${b.id}">${escapeHtml(b.title)} - ${b.point} puan</option>`).join('')}</select><button>Ödünç İşle</button></form></section><section class="panel"><h2>Kart Öner</h2><form method="post" action="/suggest-card"><input name="title" placeholder="Kart adı"><input name="requiredBooks" placeholder="Gerekli kitap" type="number"><input name="requiredPoints" placeholder="Gerekli puan" type="number"><button>Öner</button></form></section></main>`);
 }
 return send(res, nav(user)+`<main class="hero"><h1>Library Legends Türkiye</h1><p>Kitap ödünç alma, etkinlik katılımı ve kültürel miras kartlarını birleştiren oyunlaştırılmış kütüphane sistemi.</p><div class="actions"><a class="btn" href="/login-user">Kullanıcı Girişi</a><a class="btn" href="/login-library">Kütüphane/Admin Girişi</a></div><h2>Öne Çıkan Kartlar</h2><div class="grid">${db.cards.slice(0,6).map(c=>cardHtml(c,user,db)).join('')}</div></main>`);
}
function collectBody(req, cb){ let data=''; req.on('data',c=>data+=c); req.on('end',()=>cb(querystring.parse(data))); }
function handlePost(req,res,url){
 const db=readDb();
 if(url.pathname==='/login') return collectBody(req, body=>{ const u=db.users.find(x=>x.email===body.email && x.password===body.password); if(!u) return send(res, nav(null)+loginPage(body.type||'user','Hatalı giriş')); if(body.type==='user' && u.role!=='USER') return send(res, nav(null)+loginPage('user','Bu hesap kullanıcı girişi için uygun değil.')); if(body.type==='library' && u.role==='USER') return send(res, nav(null)+loginPage('library','Bu hesap kütüphane/admin girişi için uygun değil.')); const sid=crypto.randomBytes(16).toString('hex'); sessions.set(sid,u); res.writeHead(302,{Location:'/dashboard','Set-Cookie':`sid=${sid}; HttpOnly; Path=/; SameSite=Lax`}); res.end(); });
 if(url.pathname==='/loan') return collectBody(req, body=>{ const admin=currentUser(req); if(!admin || !['LIBRARY_ADMIN','SUPER_ADMIN','IL_ADMIN'].includes(admin.role)) return redirect(res,'/login-library'); const member=db.users.find(u=>u.tc===body.tc && u.role==='USER'); const book=db.books.find(b=>b.id==body.bookId); if(member&&book){ member.books+=1; member.points+=book.point; member.level=levelFromPoints(member.points); db.loans.push({id:db.loans.length+1,userId:member.id,bookId:book.id,libraryId:book.libraryId,date:new Date().toISOString()}); writeDb(db); } redirect(res,'/dashboard'); });
 if(url.pathname==='/suggest-card') return collectBody(req, body=>{ const admin=currentUser(req); if(!admin) return redirect(res,'/login-library'); const id=db.cards.length+1; db.cards.push({id,title:body.title||'Yeni Kart',libraryId:admin.libraryId||1,rarity:'Rare',element:'Bilgelik',requiredBooks:Number(body.requiredBooks||50),requiredPoints:Number(body.requiredPoints||200),requiredLevel:1,lore:'Kütüphane tarafından önerilen yeni kart.',icon:'✦',status:'pending'}); writeDb(db); redirect(res,'/dashboard'); });
 if(url.pathname==='/events/apply') return collectBody(req, body=>{ const user=currentUser(req); if(user&&user.role==='USER'){ db.applications.push({id:db.applications.length+1,eventId:Number(body.eventId),userId:user.id,status:'pending'}); writeDb(db); } redirect(res,'/events'); });
 redirect(res,'/');
}
const css = `
:root{--bg:#07111f;--panel:#101d33;--gold:#f7c65a;--text:#eef6ff;--muted:#a8b3c7}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at top,#1d3154,#07111f 45%);color:var(--text);font-family:Arial,Helvetica,sans-serif}nav{position:sticky;top:0;z-index:5;background:rgba(5,12,24,.88);backdrop-filter:blur(10px);padding:14px 22px;display:flex;gap:14px;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,.1)}a{color:var(--gold);text-decoration:none}.wrap,.hero{max-width:1180px;margin:auto;padding:28px}.hero h1{font-size:42px;margin-bottom:10px}.actions{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.btn,button{background:linear-gradient(135deg,#f7c65a,#b9862d);border:0;color:#170f03;padding:11px 16px;border-radius:12px;font-weight:700;cursor:pointer}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:18px}.flip-card{height:285px;perspective:1100px}.flip-inner{position:relative;width:100%;height:100%;transition:transform .75s;transform-style:preserve-3d}.flip-card:hover .flip-inner{transform:rotateY(180deg) rotateX(2deg)}.card-front,.card-back{position:absolute;inset:0;backface-visibility:hidden;border-radius:18px;padding:13px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 18px 40px rgba(0,0,0,.35)}.card-front{background:linear-gradient(145deg,#243b63,#111827)}.card-front:after{content:"";position:absolute;inset:-50%;background:radial-gradient(circle,rgba(255,255,255,.22),transparent 30%);transform:rotate(25deg);opacity:.35}.card-back{transform:rotateY(180deg);background:linear-gradient(145deg,#111827,#3b2f13);display:flex;flex-direction:column;justify-content:center;text-align:center}.card-top{display:flex;justify-content:space-between;font-size:11px;color:#fff;opacity:.9}.card-icon{font-size:54px;text-align:center;margin:16px 0 5px}.flip-card h3{margin:6px 0;text-align:center;font-size:18px}.lib{font-size:12px;color:var(--gold);text-align:center;min-height:34px}.lore{font-size:12px;color:#dce6f7;line-height:1.35;height:50px;overflow:hidden}.stats{position:absolute;left:12px;right:12px;bottom:10px;text-align:center;background:rgba(0,0,0,.28);border-radius:12px;padding:7px;font-size:12px}.locked .card-front{filter:brightness(.65) grayscale(.25)}.rarity-mythic{box-shadow:0 0 30px rgba(255,70,70,.35)}.rarity-legendary{box-shadow:0 0 30px rgba(247,198,90,.45)}.rarity-epic{box-shadow:0 0 30px rgba(174,96,255,.35)}.rarity-rare{box-shadow:0 0 30px rgba(77,166,255,.32)}.panel,.demo{background:rgba(16,29,51,.88);border:1px solid rgba(255,255,255,.12);padding:18px;border-radius:18px;margin:14px 0}.list{display:grid;gap:14px}form{display:grid;gap:10px;max-width:520px}input,select{padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:#0b1527;color:white}.alert{background:#5e1d1d;padding:12px;border-radius:12px;margin:10px 0}.statsbar{display:flex;gap:12px;flex-wrap:wrap}.statsbar span{background:var(--panel);padding:10px 14px;border-radius:14px;color:var(--gold)}@media(max-width:600px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.flip-card{height:255px}.hero h1{font-size:30px}.wrap,.hero{padding:18px}.card-icon{font-size:42px}.flip-card h3{font-size:15px}.lore{display:none}}
`;
const server=http.createServer((req,res)=>{ const url=new URL(req.url,`http://${req.headers.host}`); try{ if(req.method==='POST') return handlePost(req,res,url); return handleGet(req,res,url); }catch(e){ res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'}); res.end('Sunucu hatası: '+e.message); }});
ensureDb(); server.listen(PORT,()=>console.log('Library Legends no-npm running on '+PORT));
