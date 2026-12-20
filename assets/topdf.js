/* Turn documents into PDFs, entirely in the browser. Nothing here sends data anywhere.
   Word (.docx), spreadsheets (.xlsx .xls .ods .csv .tsv), text (.txt), Markdown (.md) and web pages (.html).
   Libraries load only when a document of that kind is added. */
(()=>{
const LIB={
 pdfmake:'https://cdn.jsdelivr.net/npm/pdfmake@0.3.16/build/pdfmake.min.js',
 fonts:'https://cdn.jsdelivr.net/npm/pdfmake@0.3.16/build/vfs_fonts.js',
 html:'https://cdn.jsdelivr.net/npm/html-to-pdfmake@3.0.0/browser.js',
 mammoth:'https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js',
 marked:'https://cdn.jsdelivr.net/npm/marked@18.4.2/lib/marked.umd.js',
 xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
};
const ext=f=>((f.name||'').match(/\.([a-z0-9]+)$/i)||[,''])[1].toLowerCase();
const KIND={docx:'word',docm:'word',xlsx:'sheet',xlsm:'sheet',xls:'sheet',ods:'sheet',csv:'sheet',tsv:'sheet',txt:'text',text:'text',log:'text',md:'md',markdown:'md',html:'html',htm:'html'};
const NOPE={doc:'Old Word .doc files',rtf:'RTF files',odt:'OpenDocument text files',pages:'Pages files',ppt:'PowerPoint files',pptx:'PowerPoint files',key:'Keynote files'};
const SIZES={letter:[612,792],a4:[595.28,841.89]};
const M=54; // 0.75 inch margins

/* Letter for North and Central America and the Philippines, A4 everywhere else. */
const paper=()=>/-(US|CA|MX|PH|CL|CO|VE|GT|CR|PA|SV|DO|PR)$/i.test(navigator.language||'en-US')?'letter':'a4';

async function libs(...keys){
 await T.script(LIB.pdfmake);await T.script(LIB.fonts);
 for(const k of keys)await T.script(LIB[k]);
}
const styles={
 defaultStyle:{font:'Roboto',fontSize:10.5,lineHeight:1.25,color:'#1b1b1b'},
 styles:{title:{fontSize:16,bold:true,margin:[0,0,0,10]},th:{bold:true,fillColor:'#eeeae2'}}
};
async function make(def,size,land){
 const [w,h]=SIZES[size];
 const out=pdfMake.createPdf({pageSize:{width:land?h:w,height:land?w:h},pageMargins:[M,M,M,M],...styles,...def});
 return new Uint8Array(await out.getBuffer());
}

/* Images in Word files: keep PNG and JPEG, redraw anything else the browser can read, size them to the page. */
async function imgInfo(type,b64){
 let src=`data:${type};base64,${b64}`;
 const im=new Image();im.src=src;
 try{await im.decode()}catch(e){return null}
 let w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return null;
 if(!/^image\/(png|jpe?g)$/i.test(type)){
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0);src=c.toDataURL('image/png');
 }
 return {src,w:Math.round(w*.75),h:Math.round(h*.75)};
}
function fitImages(node,maxW,maxH){
 if(Array.isArray(node)){node.forEach(n=>fitImages(n,maxW,maxH));return}
 if(!node||typeof node!=='object')return;
 if(node.image){
  let w=+node.width||maxW,h=+node.height||0;
  if(w>maxW){if(h)h=h*maxW/w;w=maxW}
  if(h>maxH){w=w*maxH/h;h=maxH}
  node.width=w;if(h)node.height=h;else{delete node.height;node.fit=[maxW,maxH]}
 }
 for(const k of ['stack','columns','ul','ol','text'])if(node[k])fitImages(node[k],maxW,maxH);
 if(node.table)fitImages(node.table.body,maxW/2,maxH/2);
}
function htmlDoc(html,size,title){
 const tpl=document.createElement('template');tpl.innerHTML=html;const div=tpl.content; // a template is inert: nothing in it loads
 div.querySelectorAll('script,style,noscript,iframe,object,embed,form,input,button,select,textarea,svg,video,audio,canvas,link,meta').forEach(n=>n.remove());
 div.querySelectorAll('img').forEach(n=>{if(!/^data:image\/(png|jpe?g)/i.test(n.getAttribute('src')||''))n.remove()});
 const box=document.createElement('div');box.append(div);
 const content=htmlToPdfmake(box.innerHTML,{tableAutoSize:true,removeExtraBlanks:true,defaultStyles:{
  h1:{fontSize:20,bold:true,marginBottom:8},h2:{fontSize:16,bold:true,marginBottom:6,marginTop:6},h3:{fontSize:13.5,bold:true,marginBottom:5,marginTop:4},
  h4:{fontSize:12,bold:true,marginBottom:4},h5:{fontSize:11,bold:true,marginBottom:4},h6:{fontSize:10.5,bold:true,marginBottom:4},
  p:{margin:[0,3,0,7]},a:{color:'#1f4e8c',decoration:'underline'},th:{bold:true,fillColor:'#eeeae2'},
  pre:{font:'Roboto',fontSize:9.5,preserveLeadingSpaces:true,background:'#f4f2ee',margin:[0,4,0,8]},code:{background:'#f4f2ee'}
 }});
 const [w,h]=SIZES[size];fitImages(content,w-2*M,(h-2*M)*.9);
 if(!content.length)content.push({text:'(This document has no text.)',italics:true,color:'#777'});
 return make({content,info:{title}},size);
}

async function word(file,size,title,warn){
 await libs('html','mammoth');
 let dropped=0;
 const opts={convertImage:mammoth.images.imgElement(async im=>{
  const i=await imgInfo(im.contentType,await im.readAsBase64String());
  if(!i){dropped++;return {src:''}}
  return {src:i.src,width:String(i.w),height:String(i.h)};
 })};
 let r;
 try{r=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()},opts)}
 catch(e){throw new Error(file.name+" couldn't be read as a Word document. If it's an older .doc file, save it as .docx first.")}
 if(dropped)warn(`${dropped} picture${dropped>1?'s':''} in ${file.name} use a format browsers can't draw (often EMF or WMF), so ${dropped>1?'they were':'it was'} left out.`);
 return htmlDoc(r.value,size,title);
}

async function sheet(file,size,title,warn){
 await libs('xlsx');
 const e=ext(file);let wb;
 try{
  if(e==='csv'||e==='tsv')wb=XLSX.read(await file.text(),{type:'string',raw:true,dense:true,FS:e==='tsv'?'\t':undefined});
  else wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true,dense:true});
 }catch(err){throw new Error(file.name+" couldn't be read as a spreadsheet.")}
 const MAXR=3000,MAXC=40,content=[];let land=false,cut=false;
 for(const name of wb.SheetNames){
  const ws=wb.Sheets[name];if(!ws||!ws['!ref'])continue;
  let rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:false,defval:'',blankrows:false,dateNF:'yyyy-mm-dd'});
  rows=rows.map(r=>r.map(v=>String(v??'').trim()));
  while(rows.length&&rows[rows.length-1].every(v=>!v))rows.pop();
  let cols=0;for(const r of rows)for(let c=r.length-1;c>=0;c--)if(r[c]){cols=Math.max(cols,c+1);break}
  if(!rows.length||!cols)continue;
  if(rows.length>MAXR){rows=rows.slice(0,MAXR);cut=true}
  if(cols>MAXC){cols=MAXC;cut=true}
  rows=rows.map(r=>Array.from({length:cols},(_,c)=>r[c]||''));
  if(cols>6)land=true;
  const fs=cols<=6?10:cols<=10?9:cols<=14?8:cols<=20?7:6;
  const num=/^[-+(]?[$€£¥]?\s?[\d,]*\.?\d+%?\)?$/;
  const body=rows.map((r,i)=>r.map(v=>({text:v,style:i===0?'th':undefined,alignment:i>0&&num.test(v)?'right':'left',noWrap:false})));
  if(content.length)content.push({text:'',pageBreak:'before'});
  if(wb.SheetNames.length>1||!/^(sheet1|)$/i.test(name))content.push({text:wb.SheetNames.length>1?name:title,style:'title'});
  content.push({fontSize:fs,lineHeight:1.1,table:{headerRows:1,widths:Array(cols).fill(cols<=14?'*':'auto'),body,dontBreakRows:true},
   layout:{hLineWidth:()=>.5,vLineWidth:()=>.5,hLineColor:()=>'#c9c3b8',vLineColor:()=>'#c9c3b8',paddingLeft:()=>3,paddingRight:()=>3,paddingTop:()=>2,paddingBottom:()=>2,
    fillColor:(i)=>i>0&&i%2===0?'#f8f6f2':null}});
 }
 if(!content.length)throw new Error(file.name+' has no data in it.');
 if(cut)warn(`${file.name} is large, so the PDF shows the first ${MAXR.toLocaleString()} rows and ${MAXC} columns of each sheet.`);
 return make({content,info:{title}},size,land);
}

async function text(file,size,title){
 await libs();
 const t=(await file.text()).replace(/\r\n?/g,'\n').replace(/\t/g,'    ');
 const content=t.trim()?t.split('\n').map(l=>({text:l||' ',preserveLeadingSpaces:true})):[{text:'(This file is empty.)',italics:true,color:'#777'}];
 return make({content,defaultStyle:{...styles.defaultStyle,fontSize:10,lineHeight:1.3},info:{title}},size);
}
async function md(file,size,title){
 await libs('html','marked');
 return htmlDoc(marked.parse(await file.text(),{gfm:true}),size,title);
}
async function html(file,size,title){
 await libs('html');
 const d=new DOMParser().parseFromString(await file.text(),'text/html');
 return htmlDoc(d.body?d.body.innerHTML:'',size,d.title||title);
}

window.ToPDF={
 paper,
 kind:f=>KIND[ext(f)]||null,
 unsupported:f=>NOPE[ext(f)]||null,
 accept:Object.keys(KIND).map(e=>'.'+e).join(','),
 /* Returns the PDF as bytes. warn(msg) is called for anything worth telling the person. */
 async convert(file,size,warn=()=>{}){
  const k=KIND[ext(file)];if(!k)throw new Error(file.name+" isn't a document this tool can convert.");
  const title=file.name.replace(/\.[^.]+$/,'');
  return ({word,sheet,text,md,html})[k](file,size,title,warn);
 }
};
})();
