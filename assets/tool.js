/* Shared helpers for the free tool pages. Nothing here sends data anywhere. */
window.T={
 $:s=>document.querySelector(s),
 esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 size(b){return b<1024?b+' B':b<1048576?(b/1024).toFixed(b<10240?1:0)+' KB':(b/1048576).toFixed(1)+' MB'},
 status(el,m,err){el.textContent=m||'';el.className='status'+(err?' err':'')},
 save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},
 _s:{},
 script(src){return this._s[src]||(this._s[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete T._s[src];no(new Error('A part of this tool could not load. Check your connection and try again.'))};document.head.appendChild(s)}))},
 drop(zone,input,onFiles){
  const go=fl=>{const f=[...fl];if(f.length)onFiles(f)};
  zone.addEventListener('click',()=>input.click());
  zone.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click()}});
  input.addEventListener('change',()=>{go(input.files);input.value=''});
  ['dragenter','dragover'].forEach(t=>zone.addEventListener(t,e=>{e.preventDefault();zone.classList.add('over')}));
  ['dragleave','drop'].forEach(t=>zone.addEventListener(t,e=>{e.preventDefault();zone.classList.remove('over')}));
  zone.addEventListener('drop',e=>go(e.dataTransfer.files));
 },
 HEIC:'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js',
 isHeic:f=>/\.(heic|heif)$/i.test(f.name||'')||/image\/hei[cf]/i.test(f.type||''),
 isImage:f=>/^image\//.test(f.type||'')||/\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?)$/i.test(f.name||''),
 /* Open any image the browser can read (plus HEIC from iPhones) as something we can draw on a canvas. */
 async decode(file,onHeic){
  try{return await this._bitmap(file)}catch(e){if(!this.isHeic(file))throw new Error(file.name+" couldn't be opened as an image.")}
  onHeic&&onHeic();
  await this.script(this.HEIC);
  let out;
  try{out=await heic2any({blob:file,toType:'image/jpeg',quality:.92})}catch(e){throw new Error(file.name+" couldn't be read as a HEIC photo.")}
  return this._bitmap(Array.isArray(out)?out[0]:out);
 },
 async _bitmap(blob){
  if(window.createImageBitmap){try{return await createImageBitmap(blob,{imageOrientation:'from-image'})}catch(e){}}
  const url=URL.createObjectURL(blob);
  try{const img=new Image();img.src=url;await img.decode();return img}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}
 },
 dims:b=>[b.naturalWidth||b.width,b.naturalHeight||b.height],
 blob:(canvas,type,q)=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(new Error('Your browser could not create that image. It may be too large.')),type,q)),
 /* EXIF orientation of a JPEG (1 = upright), so phone photos aren't placed sideways. */
 jpegOrientation(buf){
  const v=new DataView(buf);if(v.byteLength<4||v.getUint16(0)!==0xFFD8)return 0;
  let o=2;
  while(o+4<v.byteLength){
   const m=v.getUint16(o),len=v.getUint16(o+2);
   if(m===0xFFE1&&v.getUint32(o+4)===0x45786966){
    const t=o+10,le=v.getUint16(t)===0x4949,u16=x=>v.getUint16(x,le),u32=x=>v.getUint32(x,le);
    const ifd=t+u32(t+4),n=u16(ifd);
    for(let i=0;i<n;i++){const e=ifd+2+i*12;if(e+10>v.byteLength)break;if(u16(e)===0x0112)return u16(e+8)}
    return 1;
   }
   if((m&0xFF00)!==0xFF00||m===0xFFDA)break;
   o+=2+len;
  }
  return 1;
 }
};
