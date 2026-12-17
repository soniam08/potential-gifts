import { KEY, MAX, TYPES, OCCASIONS, CREATE_OCCASION, cents, hrefFor, suggestions, read, demoIdeas, searchIdeas, ideaFromCollection, demoCollections, occasionNames, normalize, cleanOccasion, validPhoto, type Gift, type Collection } from "./gifts.js";
type InputLike=HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement;
type InputId="budget"|"occasion-name"|"idea-search"|`gift-${"name"|"shop"|"price"|"shipping"|"occasion"|"url"|"why"|"receipt"}`|`series-${keyof Omit<Collection,"id">}`|`profile-${keyof ReturnType<typeof read>["profile"]}`;
type IdElement<K> = K extends "idea-dialog"|"profile-dialog"|"collection-dialog" ? HTMLDialogElement :
 K extends "idea-form"|"profile-form"|"collection-form" ? HTMLFormElement :
 K extends "gift-camera-file"|"gift-gallery-file" ? HTMLInputElement :
 K extends "gift-photo-preview" ? HTMLImageElement :
 K extends "gift-history" ? HTMLDetailsElement :
 K extends "gift-occasion"|"idea-occasion"|"occasion" ? HTMLSelectElement :
 K extends InputId ? InputLike : HTMLElement;
function $<K extends string>(id:K):IdElement<K>{
 const el=document.getElementById(id);
 if(!el) throw new Error("Falta elemento: "+id);
 return el as IdElement<K>;
}
const mk=<K extends keyof HTMLElementTagNameMap>(tag:K,txt="",cls="")=>Object.assign(document.createElement(tag),{textContent:txt,className:cls});
 const fmt=new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"}), euro=(n:number)=>fmt.format(n/100);
 const value=(n:number|null)=>n===null?"":(n/100).toFixed(2).replace(".",",");
 let data=read({getItem:key=>window.localStorage.getItem(key)}),demo=false,adding:string|null=null,seriesId:string|null=null;
 let pendingPhoto="",photoVersion=0,waitingPhoto=false;
 function showPhoto(){
  const photo=$("gift-photo-preview");
  if(pendingPhoto)photo.src=pendingPhoto;else photo.removeAttribute("src");
  photo.hidden=$("gift-photo-remove").hidden=!pendingPhoto;
 }
 function resetPhoto(photo=""){
  photoVersion++;pendingPhoto=validPhoto(photo);waitingPhoto=false;
  $("gift-camera-file").value=$("gift-gallery-file").value="";
  $("gift-photo-status").textContent="";showPhoto();
 }
 function pickPhoto(inputId:"gift-camera-file"|"gift-gallery-file"){$(inputId).click();}
 $("gift-camera").onclick=()=>pickPhoto("gift-camera-file");
 $("gift-gallery").onclick=()=>pickPhoto("gift-gallery-file");
 $("gift-photo-remove").onclick=()=>resetPhoto();
 $("idea-dialog").addEventListener("close",()=>resetPhoto());
 function preparePhoto(e:Event){
  const input=e.currentTarget as HTMLInputElement;
  const file=input.files?.[0];input.value="";if(!file)return;
  const version=++photoVersion,status=$("gift-photo-status");waitingPhoto=false;
  if(file.size>25*1024*1024){status.textContent="Elige una imagen de menos de 25 MB.";return;}
  waitingPhoto=true;status.textContent="Preparando la foto…";
  const image=new Image(),url=URL.createObjectURL(file);
  const finish=(message:string)=>{URL.revokeObjectURL(url);if(version!==photoVersion)return false;waitingPhoto=false;status.textContent=message;return true;};
  image.onload=()=>{
   if(!finish(""))return;
   try{
    const canvas=mk("canvas"),ratio=Math.min(1,280/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas no disponible");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
    let next="";for(const quality of [.8,.65,.45,.28]){next=validPhoto(canvas.toDataURL("image/jpeg",quality));if(next)break;}
    if(!next)throw new Error("Foto demasiado grande");
    pendingPhoto=next;showPhoto();
   }catch{status.textContent="No se pudo preparar la foto. Prueba con otra.";}
  };
  image.onerror=()=>finish("No se pudo abrir la imagen. Prueba con otra.");
  image.src=url;
 }
 $("gift-camera-file").onchange=$("gift-gallery-file").onchange=preparePhoto;
 const list=()=>demo?demoIdeas():data.ideas;
 const id=()=>window.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
 function toast(s:string){$("toast").hidden=!s;$("toast").textContent=s;}
 function save(message=""){try{window.localStorage.setItem(KEY,JSON.stringify(data));if(message)toast(message);}catch{toast("No se pudo guardar en el navegador; los cambios quedarán solo en esta sesión.");}}
 function populateOccasions(selectId:"occasion"|"idea-occasion"|"gift-occasion",isGift=false){
  const node=$(selectId), previous=node.value, names=occasionNames(data.customOccasions), options=[];
  const option=(label:string,value:string)=>{const item=mk("option",label);item.value=value;return item;};
  if(!isGift)options.push(option("Todas las ocasiones",""));
  for(const name of names)options.push(option(name,name));
  if(isGift)options.push(option("+ Crear ocasión…",CREATE_OCCASION));
  node.replaceChildren(...options);
  node.value=names.includes(previous)?previous:isGift?"Sin ocasión":"";
 }
 function toggleOccasionCreate(){
  const show=$("gift-occasion").value===CREATE_OCCASION;
  $("occasion-create-field").hidden=!show;
  if(show)$("occasion-name").focus();
 }
 function renderProfile(){
  const p=data.profile,parts=[p.name&&("Para "+p.name),p.colors&&("Colores: "+p.colors),p.shirt&&("Camisa: "+p.shirt),p.trousers&&("Pantalón: "+p.trousers),p.shoe&&("Zapato: "+p.shoe),p.style];
  const text=parts.filter(Boolean).join(" · ");$("profile-summary").hidden=!text;$("profile-summary").textContent=text;
 }
 function resultList(parent:HTMLElement,title:string,entries:[string, number|null, boolean, number?][]){
  if(!entries.length)return;const h=mk("h3",title),ul=mk("ul","","results-list");for(const [label,amount,provisional,remainder] of entries){
   const li=mk("li","",provisional?"provisional":remainder===0?"budget-exact":"");li.append(mk("span",label));
   if(amount!==null){
    const value=mk("span","","budget-nums");value.append(mk("strong",euro(amount)));
    if(typeof remainder==="number")value.append(mk("small",remainder===0?"Justo":"Sobran "+euro(remainder)));
    li.append(value);
   }
   ul.append(li);
  }parent.append(h,ul);
 }
 function renderResults(){
  const root=$("results"),budget=cents($("budget").value),scope=$("occasion").value;root.replaceChildren();
  if(budget===null){$("budget-help").textContent=$("budget").value.trim()?"Escribe un importe válido con hasta dos decimales.":"Calcula con tus ideas guardadas, sin buscar en tiendas.";return;}
  $("budget-help").textContent="El límite es un máximo. Incluye los envíos anotados y excluye lo que ya compraste o regalaste.";
  const r=suggestions(list().filter(a=>!scope||a.occasion===scope),budget);
  if(!r.single.length&&!r.unknown.length)root.append(mk("p","No hay ideas pendientes con ese presupuesto y ocasión.","quiet"));
  if(!r.exact.length&&r.single.length)root.append(mk("p","Nada suma el importe exacto. Estas opciones no pasan del máximo.","quiet"));
  resultList(root,"Presupuesto justo",r.exact.map(a=>[a.items.map(x=>x.name).join(" + "),a.total,false,0]));
  resultList(root,"Combinaciones por debajo",r.under.map(a=>[a.items.map(x=>x.name).join(" + "),a.total,false,budget-a.total]));
  resultList(root,"Ideas con total confirmado",r.single.filter(a=>a.price+(a.shipping as number)<budget).map(a=>[a.name,a.price+(a.shipping as number),false,budget-a.price-(a.shipping as number)]));
  resultList(root,"Envío pendiente",r.unknown.map(a=>[a.name+" · "+euro(a.price)+" antes del envío",null,true]));
 }
 function renderIdeas(){
  const scope=$("idea-occasion").value,all=searchIdeas(list().filter(g=>!scope||g.occasion===scope),$("idea-search").value);
  const target=$("ideas"),history=$("gift-history-list"), pending=all.filter(v=>!v.giftedOn),gifted=all.filter(v=>v.giftedOn).sort((a,b)=>(b.giftedOn??"").localeCompare(a.giftedOn??""));
  target.replaceChildren();history.replaceChildren();
  $("idea-count").textContent=pending.length+(pending.length===1?" idea":" ideas");$("no-ideas").hidden=pending.length>0;
  $("no-ideas").textContent=list().some(g=>!g.giftedOn)?"No hay ideas que coincidan con ese filtro.":"Guarda un regalo que ya hayas visto: una prenda, un detalle o una experiencia.";
  $("gift-history-count").textContent=String(gifted.length);$("gift-history-empty").hidden=gifted.length>0;
  $("demo").textContent=demo?"Cerrar ejemplos":"Probar con ejemplos";$("demo-tag").hidden=!demo;
  for(const [items,dest] of [[pending,target],[gifted,history]] as const)for(const g of items){
   const li=mk("li","","gift"+(g.bought?" bought":"")), top=mk("div","","head");top.append(mk("h3",g.name),mk("strong",euro(g.price)));
   let status=g.bought?"Comprado":"";
   if(g.giftedOn){const [year,month,day]=g.giftedOn.split("-");status="Regalado el "+day+"/"+month+"/"+year;}
   li.append(top,mk("p",[g.shop,g.occasion,status,g.shipping===null?"Envío por confirmar":g.shipping===0?"Sin coste de envío":"Envío: "+euro(g.shipping)].filter(Boolean).join(" · "),"quiet gift-note"));
   const photo=validPhoto(g.photo);if(photo){const img=mk("img","","gift-thumb");img.alt="Foto de "+g.name;img.loading="lazy";img.src=photo;li.append(img);}
   if(g.why)li.append(mk("p",g.why,"quiet"));
   if(g.receipt)li.append(mk("p","Ticket: "+g.receipt,"quiet"));
   if(!demo){
    const row=mk("div","","buttons");
    const add=(name:string,fn:()=>void,cls="button")=>{const b=mk("button",name,cls);b.type="button";b.onclick=fn;row.append(b);};
    add("Editar",()=>openIdea(g));
    if(g.giftedOn)add("Quitar de regalados",()=>{g.giftedOn="";save("Idea devuelta a la lista.");render();});
    else{
     add(g.bought?"Marcar pendiente":"Marcar comprado",()=>{g.bought=!g.bought;save(g.bought?"Idea marcada como comprada.":"Idea marcada como pendiente.");render();});
     add("Marcar como regalado",()=>{const t=new Date();g.giftedOn=String(t.getFullYear())+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");$("gift-history").open=true;save("Idea añadida a Ya regalados.");render();},"button secondary");
    }
    const url=hrefFor(g.url);if(url){const a=mk("a","Abrir enlace ↗","button");a.href=url;a.target="_blank";a.rel="noopener noreferrer";row.append(a);}
    add("Borrar",()=>{if(!window.confirm("¿Borrar «"+g.name+"» del cuaderno?"))return;data.ideas=data.ideas.filter(x=>x.id!==g.id);save("Idea borrada.");render();$("idea-open").focus();},"button danger");
    li.append(row);
   }
   dest.append(li);
  }
 }
 function renderCollections(){
  const target=$("collections"), items=demo?demoCollections():data.collections;
  target.replaceChildren();$("no-collections").hidden=!!items.length;
  for(const c of items){
   const li=mk("li","","gift collection-card"),top=mk("div","","head");top.append(mk("h3",c.name),mk("span",c.type,"status"));li.append(top);
   for(const [label,v] of [["Por dónde va",c.progress],["Tiene",c.owned],["Próximo regalo",c.next],["Nota",c.note]]){
    if(!v)continue;const line=mk("p","","quiet collection-entry");line.append(mk("strong",label+": "),mk("span",v));li.append(line);
   }
   if(!demo){
    const row=mk("div","","buttons");
    const add=(name:string,action:()=>void,cls="button")=>{const b=mk("button",name,cls);b.type="button";b.onclick=action;row.append(b);};
    add("Convertir en idea",()=>openIdea(null,ideaFromCollection(c)),"button secondary");
    add("Editar",()=>openCollection(c));
    add("Borrar",()=>{if(!window.confirm("¿Borrar «"+c.name+"» del seguimiento?"))return;data.collections=data.collections.filter(item=>item.id!==c.id);save("Seguimiento borrado.");renderCollections();$("collection-open").focus();},"button danger");
    li.append(row);
   }
   target.append(li);
  }
 }
 function render(){
  populateOccasions("occasion");populateOccasions("idea-occasion");
  renderProfile();renderIdeas();renderCollections();
  $("budget").value=demo?"50":data.budget;$("occasion").value=demo?"Navidad":data.occasion;
  renderResults();
 }
 function openIdea(g:Gift|null,prefill?:ReturnType<typeof ideaFromCollection>){
  populateOccasions("gift-occasion",true);$("occasion-name").value="";$("occasion-create-field").hidden=true;
  adding=g?.id??null;resetPhoto(g?.photo);$("idea-title").textContent=g?"Editar idea":"Nueva idea";$("idea-error").textContent="";
  $("gift-name").value=g?.name??prefill?.name??"";$("gift-shop").value=g?.shop??"";$("gift-price").value=g?value(g.price):"";$("gift-shipping").value=g?value(g.shipping):"";$("gift-occasion").value=g?.occasion??"Sin ocasión";$("gift-url").value=g?.url??"";$("gift-why").value=(g?.why??prefill?.why??"").slice(0,260);$("gift-receipt").value=g?.receipt??"";$("idea-dialog").showModal();$("gift-name").focus();
 }
 $("idea-open").onclick=()=>openIdea(null);
 $("idea-search").oninput=renderIdeas;
 $("idea-occasion").onchange=renderIdeas;
 $("gift-occasion").onchange=toggleOccasionCreate;
 const seriesFields=["name","type","progress","owned","next","note"] as const;
 function openCollection(c:Collection|null){
  seriesId=c?.id??null;$("collection-title").textContent=c?"Editar seguimiento":"Nuevo seguimiento";$("series-error").textContent="";
  for(const k of seriesFields)$(`series-${k}`).value=c?.[k]??(k==="type"?"Manga":"");
  $("collection-dialog").showModal();$("series-name").focus();
 }
 $("collection-open").onclick=()=>openCollection(null);
 $("collection-form").onsubmit=e=>{
  e.preventDefault();const next=Object.fromEntries(seriesFields.map(k=>[k,$(`series-${k}`).value.trim()])) as Omit<Collection,"id">;
  if(!next.name||!TYPES.includes(next.type)){$("series-error").textContent="Añade un nombre y un tipo de seguimiento.";$("series-name").focus();return;}
  if(!seriesId&&data.collections.length>=MAX){$("series-error").textContent="Puedes guardar hasta 60 seguimientos. Borra uno antes de añadir otro.";return;}
  const existing=data.collections.find(x=>x.id===seriesId);if(existing)Object.assign(existing,next);else data.collections.unshift({id:id(),...next});
  demo=false;save(existing?"Seguimiento actualizado.":"Seguimiento guardado.");$("collection-dialog").close();render();
 };
 $("demo").onclick=()=>{demo=!demo;render();};
 $("budget").oninput=()=>{if(!demo){data.budget=$("budget").value;save();}renderResults();};
 $("occasion").onchange=()=>{if(!demo){data.occasion=$("occasion").value;save();}renderResults();};
 $("idea-form").onsubmit=e=>{
  e.preventDefault();const name=$("gift-name").value.trim(),price=cents($("gift-price").value),rawShip=$("gift-shipping").value.trim(),shipping=rawShip?cents(rawShip):null,rawUrl=$("gift-url").value.trim(),url=hrefFor(rawUrl);
  const error=(txt:string,field:InputId)=>{$("idea-error").textContent=txt;$(field).focus();};
  if(waitingPhoto){$("gift-photo-status").textContent="Espera a que se prepare la foto antes de guardar.";return;}
  if(!name)return error("Escribe el nombre de la idea.","gift-name");
  if(price===null)return error("Escribe un precio válido (por ejemplo, 24,50).","gift-price");
  if(rawShip&&shipping===null)return error("El envío debe ser un importe válido, 0 o quedar en blanco.","gift-shipping");
  if(rawUrl&&!url)return error("Usa una dirección web que empiece por https:// o http://.","gift-url");
  if(!adding&&data.ideas.length>=MAX)return error("El cuaderno admite 60 ideas. Borra una antes de añadir otra.","gift-name");
  let occasion=$("gift-occasion").value;
  if(occasion===CREATE_OCCASION){
   const label=cleanOccasion($("occasion-name").value), current=occasionNames(data.customOccasions), same=current.find(n=>normalize(n)===normalize(label));
   if(same)occasion=same;
   else{
    if(occasionNames([label]).length===OCCASIONS.length)return error("Escribe un nombre de ocasión de 2 a 36 caracteres.","occasion-name");
    if(data.customOccasions.length>=36)return error("Puedes guardar hasta 36 ocasiones personalizadas.","occasion-name");
    data.customOccasions.push(label);occasion=label;
   }
  }
  if(!occasionNames(data.customOccasions).includes(occasion))occasion="Sin ocasión";
  const existing=data.ideas.find(x=>x.id===adding),next={name,price,shipping,url,photo:pendingPhoto,shop:$("gift-shop").value.trim(),why:$("gift-why").value.trim(),receipt:$("gift-receipt").value.trim(),occasion};
  if(existing)Object.assign(existing,next);else data.ideas.unshift({id:id(),bought:false,...next});
  demo=false;$("idea-search").value="";$("idea-occasion").value="";save(existing?"Idea actualizada.":"Idea guardada.");$("idea-dialog").close();render();
 };
 $("profile-open").onclick=()=>{for(const k of Object.keys(data.profile) as (keyof typeof data.profile)[])$(`profile-${k}`).value=data.profile[k];$("profile-dialog").showModal();};
 $("profile-form").onsubmit=e=>{e.preventDefault();for(const k of Object.keys(data.profile) as (keyof typeof data.profile)[])data.profile[k]=$(`profile-${k}`).value.trim();save("Ficha guardada.");$("profile-dialog").close();renderProfile();};
 for(const b of document.querySelectorAll<HTMLButtonElement>("[data-close]"))b.onclick=()=>{const dialog=document.getElementById(b.dataset.close??"");if(dialog instanceof HTMLDialogElement)dialog.close();};
 render();
