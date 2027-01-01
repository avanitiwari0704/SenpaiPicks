const $ = s => document.querySelector(s);
const moods=['All moods','Comedy','Action','Romantic','Sad','Hatke'];
const icons=['✦','😂','🔥','💕','😭','🌀'];
const order=[1,22,23,5,3,2,21,0,18,12,4,7,6,20,9,8,11,13,14,19,17,10,15,16];
let mood=0, savedOnly=false, index=0, results=[], saved=new Set();
try {saved=new Set(JSON.parse(localStorage.senpaiList || '[]'))} catch {}
const label=a=>saved.has(a.id)?'✓ In My List': '＋ My List';
const metadata=a=>'<b>★ '+(a.score||'Unrated')+'</b>　•　'+a.year+'　•　'+(a.kind==='movie'||(!a.remote&&a.eps===1)?'Movie':a.eps?a.eps+' episodes':'Anime');
let extras={};
try {extras=JSON.parse(localStorage.senpaiExtras||'{}')}catch{}
function toggle(a){
 if(a.remote&&typeof a.id==="string"){
  if(saved.has(a.id)) delete extras[a.id]; else extras[a.id]=a;
 }
 if(saved.has(a.id)) saved.delete(a.id); else saved.add(a.id);
 try{localStorage.senpaiExtras=JSON.stringify(extras);localStorage.senpaiList=JSON.stringify([...saved])}
 catch{$('footer').textContent='Storage unavailable. Your list will reset on refresh.'}
 paint();
 $('#add').textContent=label(a);
}
function openShow(a){
 const d=$('dialog');
 $('#name').textContent=a.title;
 $('#info').innerHTML=metadata(a);
 $('dialog img').src=poster(a);
 $('dialog p').textContent=a.syn;
 $('dialog a').href='https://kitsu.app/anime/'+a.slug;
 $('#add').textContent=label(a);
 $('#add').onclick=()=>toggle(a);
 d.showModal();d.scrollTop=0;
}
$('#close').onclick=()=>$('dialog').close();
function feature(n){
 index=(n+results.length)%results.length;
 const a=results[index];
 const art=$('#art');
 art.style.backgroundImage='url("'+(a.remote?a.banner||a.poster:'art/b'+a.id+'.webp')+'")';
 art.style.backgroundSize=a.remote&&!a.banner?'auto 100%':'cover';
 art.style.backgroundPosition=a.remote&&!a.banner?'right center':'';
 $('h1').textContent=a.title;
 $('#meta').innerHTML=metadata(a);
 $('#intro').textContent=a.id===1?'When Yuji Itadori swallows a cursed object to save his friends, he enters a hidden world of sorcerers and deadly curses.':a.syn;
 $('#details').onclick=()=>openShow(a);
 $('#save').textContent=label(a);
 $('#save').onclick=()=>toggle(a);
 $('output').textContent=String(index+1).padStart(2,'0')+' / '+results.length;
 $('#controls').hidden=results.length<2;
}
const feed=$('#feed'), year=$('#year'), more=$('#more'), statusBox=$('#status');
for(let i=new Date().getFullYear()+2;i>=1900;i--) year.add(new Option(i,i));
const poster=a=>a.remote?a.poster:'art/p'+a.id+'.webp';
const genres=['','comedy','action','romance','drama','mystery'];
let offset=0, controller, timer;
function imageURL(url){
 try{const u=new URL(url);return u.protocol==='https:'?u.href:''}catch{return ''}
}
function normalize({attributes:a,id,relationships},categories){
 const tags=relationships?.categories?.data?.map(x=>categories.get(x.id))||[];
 const matches=genres.map((slug,i)=>tags.includes(slug)?i:'').join('');
 if(feed.value==='old' && !(Number(a.startDate?.slice(0,4))>=1900))return null;
 const local=shows.find(x=>x.slug===a.slug);
 const title=a.titles?.en||a.canonicalTitle;
 if(!title||a.nsfw||a.ageRating==='R18'||!a.slug)return null;
 const pic=imageURL(a.posterImage?.large||a.posterImage?.original);
 return {id:local?.id??'k'+id,remote:true,slug:encodeURIComponent(a.slug),title,
  alt:a.canonicalTitle,year:Number(a.startDate?.slice(0,4))||'TBA',
  score:a.averageRating?(Number(a.averageRating)/10).toFixed(1):null,
  eps:Number(a.episodeCount)||null,kind:a.subtype,
  syn:a.synopsis||'Synopsis coming soon.',poster:pic,banner:imageURL(a.coverImage?.large),
  m:local?.m||matches||String(mood)};
}
function paint(){
 const q=$('#search').value.trim();
 $('#list').setAttribute('aria-pressed',savedOnly);
 $('.browse').hidden=savedOnly;
 [...$('#filters').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===mood));
 if(savedOnly) results=[...shows,...Object.values(extras)].filter(a=>saved.has(a.id)&&(!mood||a.m.includes(mood))&&(a.title+' '+a.alt).toLowerCase().includes(q.toLowerCase()));
 $('#hero').hidden=savedOnly||!!q||!results.length;
 if(!$('#hero').hidden)feature(index);
 $('h2').textContent=savedOnly?'My List':q?'Search results':feed.selectedOptions[0].text+(year.value?' · '+year.value:'');
 const grid=$('#grid');grid.replaceChildren();
 if(!results.length)grid.textContent=savedOnly&&!saved.size?'Save anime with ＋ My List to see them here.':statusBox.textContent?'':'No matches. Try another title or filter.';
 for(const a of results){
  const b=document.createElement('button'),img=document.createElement('img'),badge=document.createElement('small');
  img.alt='';img.loading='lazy';if(poster(a))img.src=poster(a);
  img.onerror=()=>img.removeAttribute('src');
  badge.textContent=a.score?'★ '+a.score:a.year;
  b.append(img,badge,document.createTextNode(a.title));b.onclick=()=>openShow(a);grid.append(b);
 }
}
function fallback(){
 const q=$('#search').value.trim().toLowerCase();
 return order.map(i=>shows[i]).filter(a=>(!mood||a.m.includes(mood))&&(!year.value||year.value===a.year)&&(a.title+' '+a.alt).toLowerCase().includes(q));
}
async function load(){
 const request=controller=new AbortController();
 const timeout=setTimeout(()=>request.abort(),10000);
 statusBox.textContent='Loading catalog…';more.hidden=true;
 const q=$('#search').value.trim();
 const params=new URLSearchParams({include:'categories','page[limit]':20,'page[offset]':offset});
 if(q)params.set('filter[text]',q);
 if(mood)params.set('filter[categories]',genres[mood]);
 if(year.value)params.set('filter[seasonYear]',year.value);
 const mode=feed.value;
 if(['upcoming','current'].includes(mode))params.set('filter[status]',mode);
 if(mode==='old')params.set('filter[status]','finished');
 if(mode==='latest')params.set('filter[status]','current,finished');
 if(!q||mode!=='popular')params.set('sort',({popular:'-userCount',latest:'-startDate',added:'-createdAt',current:'-startDate',upcoming:'startDate',old:'startDate'})[mode]);
 try{
  const response=await fetch('https://kitsu.io/api/edge/anime?'+params,{signal:request.signal});
  if(!response.ok)throw Error();
  const page=await response.json();
  if(controller!==request)return;
  const categories=new Map((page.included||[]).map(x=>[x.id,x.attributes.slug]));
  const next=page.data.map(x=>normalize(x,categories)).filter(Boolean);
  if(!offset)results=[];
  for(const a of next)if(!results.some(x=>x.id===a.id))results.push(a);
  offset+=page.data.length;
  more.hidden=!page.links?.next||!page.data.length;
  more.textContent='Load more';
  statusBox.textContent=results.length?results.length+' titles loaded':more.hidden?'':'No suitable titles on this page.';
 }catch{
  if(controller!==request)return;
  if(!offset)results=fallback();
  statusBox.textContent=offset?'Could not load more titles.':'Live catalog unavailable. Showing matching offline picks only.';
  more.hidden=false;more.textContent='Retry';
 }finally{clearTimeout(timeout)}
 paint();
}
function refresh(delay=0){
 controller?.abort();controller=null;clearTimeout(timer);
 offset=index=0;more.hidden=true;
 statusBox.textContent=savedOnly?'':'Loading catalog…';
 results=feed.value==='popular'?fallback():[];
 paint();
 if(!savedOnly)timer=setTimeout(load,delay);
}
moods.forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=icons[i]+'　'+name;
 b.onclick=()=>{mood=i;refresh()};$('#filters').append(b);
});
function reset(list=false){
 savedOnly=list;$('#search').value='';mood=0;year.value='';feed.value='popular';refresh();
}
$('#home').onclick=()=>reset();
$('#list').onclick=()=>reset(!savedOnly);
$('#search').oninput=()=>{if(!savedOnly){feed.value='popular';year.value='';mood=0}refresh(400)};
feed.onchange=year.onchange=()=>refresh();
more.onclick=load;
$('#prev').onclick=()=>feature(index-1);
$('#next').onclick=()=>feature(index+1);
$('#random').onclick=()=>{
 if(!results.length)reset();
 const n=(index+1+Math.floor(Math.random()*(results.length-1)))%results.length;
 if($('#hero').hidden)openShow(results[n]);else feature(n);
};
refresh();
