'use strict';
/* ============ MiSuscripción PRO Web · capa de nube (Supabase) ============
   Mismo patrón que MiTanda / Mi Liga: un espacio de trabajo por cliente,
   estado JSON completo en la nube, acceso solo por RPC (ms_*), PIN por
   dispositivo. La licencia Android (pro-license.js) queda PUENTEADA:
   proState()/pro31Paint() se reemplazan para que mande el estado
   comercial del espacio (plan + paid_until + suspended de Supabase).
   - Crear espacio => prueba gratis de 7 días (paid_until = hoy + 7).
   - Vencido o suspendido => modo consulta (ver y exportar respaldo;
     no modificar), reutilizando el modo pro-readonly de la PRO.
   - Suspendido => la app ni siquiera abre (pantalla de suspensión) y
     ms_save_state devuelve false del lado del servidor. */
var MS_SUPA='https://tyoplpwmgynwsgttodzp.supabase.co';
var MS_ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR5b3BscHdtZ3lud3NndHRvZHpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjY0ODYsImV4cCI6MjExMTgwMjQ4Nn0.IETzj2hvr38uP31DkwzZQRfq_y12__PiyRXSw5w7DV0';
var MS_UUIDRE=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
var MS_PLAN_NAMES={trial:'Prueba gratis',mensual:'Mensual',trimestral:'Trimestral',semestral:'Semestral',anual:'Anual',permanente:'Permanente'};

var MS={id:null,pin:'',name:'',plan:'',paidUntil:null,suspended:false,
        consulta:true,booted:false,blocked:false,updatedAt:null,
        lastPush:'',pushT:null,lastWarn:0,barKey:''};
window.MS=MS;

function msRpc(fn,args){
  return fetch(MS_SUPA+'/rest/v1/rpc/'+fn,{method:'POST',
    headers:{'apikey':MS_ANON,'Authorization':'Bearer '+MS_ANON,'Content-Type':'application/json'},
    body:JSON.stringify(args)})
    .then(function(r){return r.json().catch(function(){return undefined;});})
    .catch(function(){return undefined;}); /* undefined = fallo de red; null = la RPC devolvió null */
}
window.MS_rpc=msRpc;

function msTodayStr(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function msDaysLeft(){
  if(!MS.paidUntil)return null;
  var a=Date.parse(MS.paidUntil+'T00:00:00Z'),b=Date.parse(msTodayStr()+'T00:00:00Z');
  if(isNaN(a)||isNaN(b))return null;
  return Math.round((a-b)/864e5);
}
function msActive(){
  if(MS.suspended)return false;
  if(MS.plan==='permanente')return true;
  if(!MS.paidUntil)return false;
  return MS.paidUntil>=msTodayStr();
}
function msCanWrite(){return !!(MS.booted&&!MS.blocked&&!MS.consulta&&msActive());}
function msComputeConsulta(){
  if(!MS.pin)return true;
  try{if(localStorage.getItem('ms_lock_'+MS.id)==='1')return true;}catch(e){}
  return false;
}

/* ---------- puente sobre la licencia PRO ---------- */
proState=function(){
  if(!MS.booted)return {ok:false,text:'Conectando con tu espacio en la nube…'};
  if(MS.suspended)return {ok:false,text:'Espacio suspendido · contacta a XG Digital para reactivarlo.'};
  if(MS.consulta)return {ok:false,text:MS.pin
    ? 'Modo consulta en este dispositivo · desbloquea para modificar.'
    : 'Modo consulta · desbloquea con el PIN del espacio para administrarlo.'};
  if(!msActive())return {ok:false,text:'Tu periodo terminó el '+(MS.paidUntil?datefmt(MS.paidUntil):'—')+' · modo consulta y respaldo. Renueva con XG Digital.'};
  if(MS.plan==='permanente')return {ok:true,text:'Plan permanente · espacio activo en la nube.'};
  var d=msDaysLeft();
  return {ok:true,text:(MS.plan==='trial'?'Prueba gratis':'Plan '+(MS_PLAN_NAMES[MS.plan]||MS.plan))+
    ' · pagado hasta el '+datefmt(MS.paidUntil)+(d!=null?' ('+d+' día'+(d===1?'':'s')+' restantes)':'')};
};
pro31Paint=function(){
  var planEl=$('pro31Plan'),daysEl=$('pro31Days'),expEl=$('pro31Expiry'),
      prog=$('pro31Progress'),notice=$('pro31Notice');
  if(!planEl||!daysEl)return;
  if(!MS.booted){planEl.textContent='MiSuscripción PRO · Nube';daysEl.textContent='Conectando…';return;}
  planEl.textContent=(MS_PLAN_NAMES[MS.plan]||'MiSuscripción PRO')+' · en la nube';
  if(MS.suspended)daysEl.textContent='Espacio suspendido';
  else if(MS.plan==='permanente')daysEl.textContent='Sin vencimiento';
  else if(MS.paidUntil){
    var d=msDaysLeft();
    daysEl.textContent=d==null?'':d<0?('Vencido hace '+Math.abs(d)+' día'+(Math.abs(d)===1?'':'s')):d===0?'Vence hoy':(d+' días restantes');
  }else daysEl.textContent='Sin fecha de pago';
  if(expEl)expEl.textContent=MS.paidUntil?('Pagado hasta: '+datefmt(MS.paidUntil)):'';
  if(prog){
    if(MS.plan==='permanente'||!MS.paidUntil)prog.hidden=true;
    else{prog.hidden=false;var dl=msDaysLeft();prog.value=dl==null?0:dl<=0?0:Math.min(100,Math.round(dl/30*100));}
  }
  if(notice)notice.textContent=MS.suspended
    ? 'Este espacio está suspendido. Contacta a XG Digital para reactivarlo.'
    : !msActive()
      ? 'Puedes consultar y respaldar tus datos; renueva con XG Digital para modificar registros.'
      : MS.consulta
        ? 'Estás en modo consulta en este dispositivo. Desbloquea con el PIN del espacio para modificar.'
        : 'Tu espacio está activo: clientes, pagos y configuración se guardan en la nube.';
};

/* ---------- persistencia en la nube ---------- */
function msSnapshot(){
  try{return JSON.stringify({clients:state.clients,payments:state.payments,prefs:prefs});}
  catch(e){return '';}
}
function msCacheMirror(){
  if(!MS.id)return;
  try{
    localStorage.setItem('ms_cache_'+MS.id,msSnapshot());
    localStorage.setItem('ms_meta_'+MS.id,JSON.stringify(
      {name:MS.name,plan:MS.plan,paidUntil:MS.paidUntil,suspended:MS.suspended}));
  }catch(e){}
}
function msApplyState(st){
  st=(st&&typeof st==='object')?st:{};
  var clients=Array.isArray(st.clients)?st.clients:[];
  var payments=Array.isArray(st.payments)?st.payments:[];
  state={clients:clients,payments:payments};
  try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}
  if(st.prefs&&typeof st.prefs==='object'){
    prefs=cleanPrefs(st.prefs);
    try{localStorage.setItem(PREFKEY,JSON.stringify(prefs));}catch(e){}
  }
  try{selected24.clear();}catch(e){}
  render();fillPrefs();applyPrefs();
  MS.lastPush=msSnapshot();
  msCacheMirror();
}
function msScheduleSave(){
  if(!MS.id)return;
  clearTimeout(MS.pushT);
  MS.pushT=setTimeout(msPush,1200);
}
async function msPush(){
  if(!msCanWrite())return;
  var snap=msSnapshot();
  if(!snap||snap===MS.lastPush)return;
  var ok=await msRpc('ms_save_state',{p_id:MS.id,p_pin:MS.pin,p_state:JSON.parse(snap)});
  if(ok===true){
    MS.lastPush=snap;MS.updatedAt=new Date().toISOString();msCacheMirror();
  }else if(ok===false&&Date.now()-MS.lastWarn>30000){
    MS.lastWarn=Date.now();
    toast('Aviso: no se pudo guardar en la nube. Revisa la vigencia de tu espacio.');
  }
}
/* La app guarda por save()/savePrefs(); se envuelven para empujar a la
   nube. El intervalo de msStartSync atrapa los caminos que escriben
   directo (write24, importar, restaurar respaldo). */
var msSaveBase=save;
save=function(){msSaveBase();msScheduleSave();};
var msSavePrefsBase=savePrefs;
savePrefs=function(){var r=msSavePrefsBase();msScheduleSave();return r;};

/* ---------- recuerdos por dispositivo ---------- */
function msMisEspacios(){
  try{return JSON.parse(localStorage.getItem('ms_mis_espacios')||'[]');}catch(e){return [];}
}
function msRemember(id,name){
  var list=msMisEspacios().filter(function(g){return g.id!==id;});
  list.unshift({id:id,name:name||'Mi espacio'});
  try{localStorage.setItem('ms_mis_espacios',JSON.stringify(list.slice(0,20)));}catch(e){}
}

/* ---------- pantallas de bloqueo / puerta ---------- */
var MS_STYLE=
'.ms-gate{position:fixed;inset:0;z-index:99998;background:var(--bg);overflow:auto;padding:22px 16px 60px}'+
'.ms-gate .wrap{max-width:560px;margin:0 auto}'+
'.ms-gate h1{font-size:26px;margin:0 0 4px}.ms-gate .sub{color:var(--muted);margin:0 0 18px}'+
'.ms-card{background:#fff;color:#18273b;border:1px solid var(--line);border-radius:15px;padding:19px;margin-bottom:14px}'+
'.ms-card h2{font-size:18px;margin:0 0 8px;color:#18273b}.ms-card p{color:#4a5a70}.ms-card label{display:block;font-weight:600;font-size:13px;margin:12px 0 5px;color:#18273b}'+
'.ms-err{display:none;background:#fcebed;color:#b8323b;border:1px solid #f0c4c8;border-radius:10px;padding:10px 12px;margin-bottom:12px}'+
'.ms-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#eaf1fe;border:1px solid #c9dbfb;color:#18273b;border-radius:12px;padding:10px 12px;margin-bottom:14px}'+
'.ms-bar-name{font-weight:700}.ms-bar-status{color:#4a5a70;font-size:13px}'+
'.ms-bar-btns{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}.ms-bar .btn{min-height:36px;padding:6px 10px;font-size:13px}'+
'.ms-mine{display:block;width:100%;text-align:left;margin-bottom:8px}';
function msInjectStyle(){
  if(document.getElementById('msStyle'))return;
  var st=document.createElement('style');st.id='msStyle';st.textContent=MS_STYLE;
  document.head.appendChild(st);
}
function msOverlay(html){
  msInjectStyle();
  var g=document.getElementById('msGate');
  if(!g){g=document.createElement('div');g.id='msGate';g.className='ms-gate';document.body.appendChild(g);}
  g.innerHTML='<div class="wrap">'+html+'</div>';
  g.style.display='block';
  window.scrollTo(0,0);
}
function msHideOverlay(){
  var g=document.getElementById('msGate');
  if(g)g.style.display='none';
}
function msBlockScreen(title,msg){
  MS.blocked=true;
  msOverlay('<h1>MiSuscripción PRO</h1><p class="sub">Gestión de clientes · XG Digital</p>'+
    '<div class="ms-card"><h2>'+esc(title)+'</h2><p>'+esc(msg)+'</p>'+
    '<button class="btn primary" style="width:100%;margin-top:10px" onclick="location.href=location.pathname">Ir al inicio</button></div>');
}
function msGateErr(msg){
  var e=document.getElementById('msGateErr');
  if(e){e.textContent=msg;e.style.display='block';}
}
function msGate(){
  var list=msMisEspacios();
  var mine=list.length?('<div class="ms-card"><h2>Mis espacios en este dispositivo</h2>'+
    list.map(function(g){
      return '<button class="btn ms-mine" onclick="location.href=\'?espacio='+g.id+'\'">☁ '+esc(g.name)+'<br><small style="color:var(--muted)">Toca para abrir</small></button>';
    }).join('')+'</div>'):'';
  msOverlay(
    '<h1>MiSuscripción PRO</h1><p class="sub">Tu negocio en la nube · crea tu espacio o abre uno con su enlace</p>'+
    '<div id="msGateErr" class="ms-err"></div>'+
    '<div class="ms-card"><h2>Crear mi espacio</h2>'+
    '<label for="msGName">Nombre de tu negocio</label><input id="msGName" type="text" maxlength="80" placeholder="Ej. SoloTV Gabriel">'+
    '<label for="msGOwner">Tu nombre</label><input id="msGOwner" type="text" maxlength="80" placeholder="Ej. Gabriel Oranday">'+
    '<label for="msGPhone">Tu WhatsApp (opcional)</label><input id="msGPhone" type="tel" maxlength="30" placeholder="81 1234 5678">'+
    '<label for="msGPin">PIN del espacio (4 a 6 números)</label><input id="msGPin" type="password" inputmode="numeric" autocomplete="off" placeholder="••••">'+
    '<label for="msGPin2">Repite el PIN</label><input id="msGPin2" type="password" inputmode="numeric" autocomplete="off" placeholder="••••">'+
    '<button class="btn primary" id="msGCreate" style="width:100%;margin-top:14px">Crear mi espacio</button>'+
    '<p style="color:#4a5a70;font-size:13px;margin:10px 0 0">Incluye <b>7 días de prueba gratis</b>. Con el PIN administras tu espacio; quien abra el enlace sin el PIN solo podrá consultar.</p></div>'+
    '<div class="ms-card"><h2>Abrir un espacio</h2>'+
    '<label for="msGCode">Pega el enlace o el código del espacio</label><input id="msGCode" type="text" placeholder="https://…?espacio=…">'+
    '<button class="btn" id="msGOpen" style="width:100%;margin-top:12px">Abrir espacio</button></div>'+
    mine);
  document.getElementById('msGCreate').addEventListener('click',msGateCreate);
  document.getElementById('msGOpen').addEventListener('click',function(){
    var v=document.getElementById('msGCode').value||'';
    var m=v.match(MS_UUIDRE);
    if(!m){msGateErr('Ese enlace o código no se ve válido.');return;}
    location.href='?espacio='+m[0];
  });
}
async function msGateCreate(){
  var name=(document.getElementById('msGName').value||'').trim();
  var owner=(document.getElementById('msGOwner').value||'').trim();
  var phone=(document.getElementById('msGPhone').value||'').trim();
  var pin=(document.getElementById('msGPin').value||'').trim();
  var pin2=(document.getElementById('msGPin2').value||'').trim();
  if(!name){msGateErr('Ponle un nombre a tu negocio.');return;}
  if(!/^\d{4,6}$/.test(pin)){msGateErr('El PIN debe tener de 4 a 6 números.');return;}
  if(pin!==pin2){msGateErr('Los dos PIN no coinciden.');return;}
  var btn=document.getElementById('msGCreate');
  btn.disabled=true;btn.textContent='Creando…';
  var id=await msRpc('ms_create_workspace',
    {p_name:name,p_pin:pin,p_owner_name:owner||null,p_owner_phone:phone||null});
  if(!id||typeof id!=='string'){
    btn.disabled=false;btn.textContent='Crear mi espacio';
    msGateErr('No se pudo crear el espacio. Revisa tu conexión e inténtalo de nuevo.');
    return;
  }
  try{localStorage.setItem('ms_pin_'+id,pin);}catch(e){}
  msRemember(id,name);
  await msRpc('ms_save_state',{p_id:id,p_pin:pin,p_state:{clients:[],payments:[],prefs:null}});
  location.href='?espacio='+id;
}

/* ---------- barra del espacio ---------- */
function msCopyText(txt){
  function done(){toast('Enlace copiado');}
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(done).catch(function(){msCopyFallback(txt);});
  }else msCopyFallback(txt);
}
function msCopyFallback(txt){
  var ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);
  ta.select();try{document.execCommand('copy');toast('Enlace copiado');}catch(e){toast('No se pudo copiar');}
  document.body.removeChild(ta);
}
function msBuildBar(){
  var key=[MS.name,MS.plan,MS.paidUntil,MS.suspended,MS.consulta].join('|');
  if(key===MS.barKey&&document.getElementById('msBar'))return;
  MS.barKey=key;
  var old=document.getElementById('msBar');if(old)old.remove();
  var status=MS.suspended?'Suspendido':!msActive()?'Vencido · solo consulta':MS.consulta?'Modo consulta':'Activo';
  var bar=document.createElement('div');
  bar.id='msBar';bar.className='ms-bar';
  bar.innerHTML='<span class="ms-bar-name">☁ '+esc(MS.name||'Mi espacio')+'</span>'+
    '<span class="ms-bar-status">'+esc(status)+
    (MS.paidUntil&&MS.plan!=='permanente'?' · pagado hasta '+datefmt(MS.paidUntil):'')+'</span>'+
    '<span class="ms-bar-btns">'+
    '<button type="button" class="btn" id="msCopyLink">Copiar enlace</button>'+
    (MS.consulta
      ? '<button type="button" class="btn" id="msUnlock">Desbloquear</button>'
      : '<button type="button" class="btn" id="msLock">Bloquear</button>')+
    '<button type="button" class="btn" id="msHome">Inicio</button></span>';
  var main=document.querySelector('main');
  if(main)main.insertBefore(bar,main.firstChild);
  document.getElementById('msCopyLink').addEventListener('click',function(){msCopyText(location.href);});
  document.getElementById('msHome').addEventListener('click',function(){location.href=location.pathname;});
  var lock=document.getElementById('msLock');
  if(lock)lock.addEventListener('click',function(){
    try{localStorage.setItem('ms_lock_'+MS.id,'1');}catch(e){}
    location.reload();
  });
  var unlock=document.getElementById('msUnlock');
  if(unlock)unlock.addEventListener('click',msUnlockSheet);
}
function msUnlockSheet(){
  msOverlay('<h1>MiSuscripción PRO</h1><p class="sub">'+esc(MS.name||'Mi espacio')+'</p>'+
    '<div id="msGateErr" class="ms-err"></div>'+
    '<div class="ms-card"><h2>Desbloquear administrador</h2>'+
    '<p style="color:#4a5a70">Escribe el PIN de este espacio para administrarlo desde este dispositivo.</p>'+
    '<label for="msUPin">PIN (4 a 6 números)</label><input id="msUPin" type="password" inputmode="numeric" autocomplete="off" placeholder="••••">'+
    '<button class="btn primary" id="msUGo" style="width:100%;margin-top:14px">Desbloquear</button>'+
    '<button class="btn" id="msUBack" style="width:100%;margin-top:8px">Volver</button></div>');
  document.getElementById('msUBack').addEventListener('click',function(){msHideOverlay();});
  document.getElementById('msUGo').addEventListener('click',async function(){
    var v=(document.getElementById('msUPin').value||'').trim();
    if(!/^\d{4,6}$/.test(v)){msGateErr('El PIN debe tener de 4 a 6 números.');return;}
    if(MS.pin&&v===MS.pin){
      try{localStorage.removeItem('ms_lock_'+MS.id);}catch(e){}
      location.reload();return;
    }
    var ok=await msRpc('ms_check_pin',{p_id:MS.id,p_pin:v});
    if(ok===true){
      try{localStorage.setItem('ms_pin_'+MS.id,v);localStorage.removeItem('ms_lock_'+MS.id);}catch(e){}
      location.reload();
    }else if(ok===false){msGateErr('Ese PIN no es el de este espacio.');}
    else{msGateErr('Sin conexión para verificar el PIN.');}
  });
}

/* ---------- arranque y sincronía ---------- */
async function msBoot(){
  try{MS.pin=localStorage.getItem('ms_pin_'+MS.id)||'';}catch(e){}
  var cache=null,meta=null;
  try{
    cache=JSON.parse(localStorage.getItem('ms_cache_'+MS.id)||'null');
    meta=JSON.parse(localStorage.getItem('ms_meta_'+MS.id)||'null');
  }catch(e){}
  if(meta){MS.name=meta.name||'';MS.plan=meta.plan||'';MS.paidUntil=meta.paidUntil||null;MS.suspended=!!meta.suspended;}
  MS.consulta=msComputeConsulta();
  if(cache)msApplyState(cache);
  var data=await msRpc('ms_get_workspace',{p_id:MS.id});
  if(data===undefined){ /* sin conexión */
    if(cache){
      MS.booted=true;MS.consulta=msComputeConsulta();
      msBuildBar();proPaint();
      toast('Sin conexión: mostrando la copia de este dispositivo.');
      msStartSync();
    }else{
      msBlockScreen('Sin conexión','No se pudo cargar tu espacio y este dispositivo no tiene una copia. Revisa tu internet y recarga la página.');
    }
    return;
  }
  if(!data){msBlockScreen('Espacio no encontrado','Este enlace no corresponde a ningún espacio de MiSuscripción. Revisa que el enlace esté completo o crea un espacio nuevo.');return;}
  MS.name=data.name||'';MS.plan=data.plan||'trial';MS.paidUntil=data.paid_until||null;
  MS.suspended=data.suspended===true;MS.updatedAt=data.updated_at||null;
  msRemember(MS.id,MS.name);
  MS.booted=true;MS.consulta=msComputeConsulta();
  if(MS.suspended){
    msCacheMirror();
    msBlockScreen('Espacio suspendido','Este espacio está suspendido. Contacta a XG Digital para reactivarlo.');
    proPaint();
    return;
  }
  msApplyState(data.state);
  msBuildBar();proPaint();
  msStartSync();
}
function msStartSync(){
  setInterval(async function(){
    if(MS.blocked)return;
    var data=await msRpc('ms_get_workspace',{p_id:MS.id});
    if(!data)return;
    MS.name=data.name||MS.name;MS.plan=data.plan||MS.plan;
    MS.paidUntil=data.paid_until||null;
    var wasSuspended=MS.suspended;
    MS.suspended=data.suspended===true;
    if(MS.suspended){
      if(!wasSuspended)msBlockScreen('Espacio suspendido','Este espacio está suspendido. Contacta a XG Digital para reactivarlo.');
      proPaint();return;
    }
    if(data.updated_at&&data.updated_at!==MS.updatedAt){
      MS.updatedAt=data.updated_at;
      if(MS.consulta)msApplyState(data.state);
    }
    msBuildBar();proPaint();
  },30000);
  /* Red de seguridad: atrapa cambios que no pasan por save()
     (write24, importar, restaurar respaldo) comparando el estado. */
  setInterval(function(){
    if(!msCanWrite())return;
    var snap=msSnapshot();
    if(snap&&snap!==MS.lastPush)msScheduleSave();
  },4000);
}

/* ---------- entrada ---------- */
(function msMain(){
  msInjectStyle();
  /* La activación Android ya no aplica en la web: se oculta su botón y
     el diálogo de bienvenida de la licencia local. */
  try{
    localStorage.setItem('xg-pro31-welcome','1');
    var w=$('pro31Welcome');if(w&&w.open)w.close();
    var po=$('proOpen');if(po)po.style.display='none';
  }catch(e){}
  var m=(location.search||'').match(MS_UUIDRE);
  var id=null;
  try{id=new URLSearchParams(location.search).get('espacio');}catch(e){}
  if(!id&&m)id=m[0];
  if(id&&MS_UUIDRE.test(id)){MS.id=id;msBoot();}
  else{msGate();}
})();
