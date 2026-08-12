const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const url = require("url");

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeThisImmediately!";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || crypto.randomBytes(24).toString("hex");
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "assessments.json");
const PUBLIC_DIR = path.join(__dirname, "public");

fs.mkdirSync(DATA_DIR, {recursive:true});
if(!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({candidates:{},results:[]},null,2));

function db(){ return JSON.parse(fs.readFileSync(DB_FILE,"utf8")); }
function save(x){ fs.writeFileSync(DB_FILE, JSON.stringify(x,null,2)); }
function id(n=16){ return crypto.randomBytes(n).toString("hex"); }
function send(res,status,obj){ res.writeHead(status,{"Content-Type":"application/json","Access-Control-Allow-Origin":"*","Cache-Control":"no-store"});res.end(JSON.stringify(obj)); }
function body(req){return new Promise((resolve,reject)=>{let b="";req.on("data",c=>{b+=c;if(b.length>2e6)req.destroy();});req.on("end",()=>{try{resolve(b?JSON.parse(b):{})}catch(e){reject(e)}})})}
function adminOK(req){return req.headers["x-admin-token"]===ADMIN_TOKEN}
function serveFile(res,file,type){
  fs.readFile(file,(e,d)=>{if(e){res.writeHead(404);return res.end("Not found")}res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store"});res.end(d)})
}
function mime(f){return f.endsWith(".html")?"text/html; charset=utf-8":f.endsWith(".json")?"application/json":"text/plain"}

const server=http.createServer(async(req,res)=>{
  const u=url.parse(req.url,true);
  try{
    if(req.method==="OPTIONS"){res.writeHead(204,{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type,X-Admin-Token","Access-Control-Allow-Methods":"GET,POST,OPTIONS"});return res.end()}
    if(req.method==="GET" && u.pathname==="/health") return send(res,200,{ok:true,service:"SAAC Internship Assessment",time:new Date().toISOString()});
    if(req.method==="GET" && u.pathname==="/admin") return serveFile(res,path.join(PUBLIC_DIR,"admin.html"),"text/html; charset=utf-8");
    if(req.method==="POST" && u.pathname==="/api/admin/login"){
      const b=await body(req);
      if(b.username===ADMIN_USER && b.password===ADMIN_PASSWORD) return send(res,200,{ok:true,token:ADMIN_TOKEN});
      return send(res,401,{ok:false,error:"Invalid credentials"});
    }
    if(req.method==="POST" && u.pathname==="/api/admin/candidate"){
      if(!adminOK(req)) return send(res,401,{error:"Unauthorized"});
      const b=await body(req); if(!b.name||!b.email)return send(res,400,{error:"Name and email required"});
      const d=db(),token=id(18);
      d.candidates[token]={token,name:b.name,email:b.email,college:b.college||"",course:b.course||"",createdAt:new Date().toISOString(),status:"Not Started",stage:0,scores:{},answers:{}};
      save(d);
      return send(res,200,{ok:true,token,candidateUrl:`/?token=${token}`});
    }
    if(req.method==="GET" && u.pathname==="/api/admin/candidates"){
      if(!adminOK(req)) return send(res,401,{error:"Unauthorized"});
      const d=db();
      return send(res,200,{candidates:Object.values(d.candidates).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))});
    }
    if(req.method==="POST" && u.pathname==="/api/session/start"){
      const b=await body(req),d=db(),c=d.candidates[b.token];
      if(!c)return send(res,404,{error:"Invalid assessment link"});
      if(c.status==="Completed"||c.status==="Failed")return send(res,409,{error:"Assessment already concluded",status:c.status});
      c.status="In Progress";c.startedAt=c.startedAt||new Date().toISOString();save(d);
      return send(res,200,{ok:true,candidate:{name:c.name,email:c.email,college:c.college,course:c.course},stage:c.stage,scores:c.scores});
    }
    if(req.method==="POST" && u.pathname==="/api/session/section"){
      const b=await body(req),d=db(),c=d.candidates[b.token];
      if(!c)return send(res,404,{error:"Invalid token"});
      if(c.status==="Completed"||c.status==="Failed")return send(res,409,{error:"Assessment concluded"});
      c.answers[b.stage]=b.answers||{};
      c.scores[b.stage]=Number(b.score)||0;
      c.stage=Number(b.nextStage);
      c.status=b.pass ? (b.nextStage>=4?"Completed":"In Progress") : "Failed";
      c.updatedAt=new Date().toISOString();
      if(c.status==="Completed"){
        const vals=Object.values(c.scores);c.overall=Math.round(vals.reduce((a,x)=>a+Number(x),0)/vals.length);
        c.finalStatus="Qualified for Final Interview";
        d.results.push({token:c.token,overall:c.overall,completedAt:c.updatedAt});
      }
      save(d);
      return send(res,200,{ok:true,status:c.status,stage:c.stage,scores:c.scores,overall:c.overall||null});
    }
    if(req.method==="GET" && u.pathname==="/api/session"){
      const c=db().candidates[u.query.token]; if(!c)return send(res,404,{error:"Invalid assessment link"});
      return send(res,200,{candidate:{name:c.name,email:c.email,college:c.college,course:c.course},status:c.status,stage:c.stage,scores:c.scores});
    }

    let file = u.pathname==="/" ? path.join(PUBLIC_DIR,"index.html") : path.join(PUBLIC_DIR,u.pathname.replace(/^\/+/,""));
    if(!file.startsWith(PUBLIC_DIR))return send(res,403,{error:"Forbidden"});
    if(fs.existsSync(file)&&fs.statSync(file).isFile())return serveFile(res,file,mime(file));
    return serveFile(res,path.join(PUBLIC_DIR,"index.html"),"text/html; charset=utf-8");
  }catch(e){console.error(e);send(res,500,{error:"Server error"})}
});
server.listen(PORT,()=>console.log(`SAAC Assessment running on port ${PORT}`));
