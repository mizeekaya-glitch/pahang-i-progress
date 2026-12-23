let draftCode='',revision=0,dirty=false,busy=false,expires='',draftMode=''
const localName='ip-draft-code-v1'
function remembered(){try{return localStorage.getItem(localName)||''}catch{return ''}}
function rememberCode(code){try{if(code)localStorage.setItem(localName,code);else localStorage.removeItem(localName);return true}catch{return false}}
function clearDraft(){draftCode='';revision=0;dirty=false;expires=''}
function draftBar(){
 return '<div class="draftline"><span id="ds" role="status">'+(dirty?'Unsaved changes':draftCode?'Saved · available until '+expires:remembered()?'Draft code on this device':'Application draft')+'</span><button id="resume" onclick="showDraft(true)">Resume application</button><button id="saveDraft" onclick="saveDraft(false)">Save draft</button>'+(draftCode?'<button onclick="showDraft(false)">View code</button>':'')+'</div>'
}
function draftDirty(){dirty=true;$('#ds').textContent='Unsaved changes'}
function until(t){return new Date(t).toLocaleString('en-GB',{timeZone:'Asia/Kuala_Lumpur',dateStyle:'medium',timeStyle:'short'})+' MYT'}
function locked(flag){busy=flag;for(let e of document.querySelectorAll('main,header'))e.inert=flag;$('#draftSubmit').disabled=flag;$('#closeDraft').disabled=flag}
function showDraft(opening){
 const box=$('#draftDialog'),input=$('#resumeCode')
 draftMode=opening?'open':'saved'
 $('#draftTitle').textContent=opening?'Resume application':'Draft saved'
 $('#draftInfo').textContent=opening?'Enter your applicant code. Anyone with it can view and edit your saved draft. Reviewer snapshot codes are separate.':'Keep this code private. It opens your latest saved draft on any device until '+expires+'. Each save adds seven days from that save. Lost codes cannot be recovered.'
 input.readOnly=!opening;input.value=opening?remembered():draftCode
 $('#remember').checked=!!input.value&&input.value===remembered()
 $('#forget').hidden=!remembered()
 $('#copyDraft').hidden=opening;$('#closeDraft').hidden=!opening
 $('#draftSubmit').textContent=opening?'Resume':'Done'
 $('#draftNotice').textContent=''
 box.showModal();input.focus();input.select()
}
async function draftKey(code){
 if(!/^[a-zA-Z0-9_-]{43}$/.test(code))throw Error('Enter the 43-character applicant resume code.')
 const raw=from64(code.replace(/-/g,'+').replace(/_/g,'/'))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',raw))
 return {key,id:Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')}
}
async function draftRequest(body){
 const r=await fetch('/api/cases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)})
 if(r.status===409)throw Error('A newer version exists or this draft expired. Resume the latest version before editing.')
 if(r.status===404)throw Error('Check the code. The draft may have expired.')
 if(!r.ok)throw Error('Unable to reach draft storage. Try again shortly.')
 return r.json()
}
function saveNext(){if(i===0)return prepareRegistration();if(i===6)return reviewNow();return saveDraft(true)}
async function saveDraft(next,register=false,silent=false){
 if(busy)return
 if(!Object.values(d).some(x=>String(x).trim())){$('#ds').textContent='Enter a detail before saving.';return}
 const first=!draftCode,code=draftCode||to64(crypto.getRandomValues(new Uint8Array(32))).slice(0,43).replace(/\+/g,'-').replace(/\//g,'_')
 const incomplete=i<6&&steps[i].some(f=>!valid(f))
 const newRef=register?(refNo||makeRef()):refNo;const step=register?0:next&&!incomplete?Math.min(i+1,6):i
 locked(true);$('#ds').textContent='Saving…'
 try{
  const {id,key}=await draftKey(code),iv=crypto.getRandomValues(new Uint8Array(12))
  const plain=new TextEncoder().encode(JSON.stringify({d,step,demo,refNo:newRef,confirmed:register||confirmed,files}))
  if(plain.length>2770000)throw Error('Please shorten long responses before saving.')
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
  const payload=pack(new Uint8Array(await new Blob([iv,ct]).arrayBuffer()))
  const res=await draftRequest({action:'draft-save',id,payload,revision})
  draftCode=code;revision=res.revision;expires=until(res.expires);dirty=false
  const top=window.scrollY
  if(register){refNo=newRef;success();return}
  go(step)
  if(!next)window.scrollTo(0,top)
  if(next&&incomplete){advance();$('#status').textContent='Draft saved. Complete the highlighted field to continue.'}
  if(!silent&&(first||!next))showDraft(false)
 }catch(err){$('#ds').textContent='Save failed';$('#status').textContent='Not saved. '+err.message;$('#status').scrollIntoView({block:'center'})}
 finally{locked(false)}
}
function initDraft(){
 const box=$('#draftDialog'),msg=$('#draftNotice'),input=$('#resumeCode')
 box.oncancel=e=>{if(busy)e.preventDefault()}
 $('#closeDraft').onclick=()=>box.close()
 $('#forget').onclick=()=>{rememberCode('');$('#remember').checked=false;$('#forget').hidden=true;if(draftMode==='open')input.value='';msg.textContent='Device code cleared. The draft remains available with its code.';if(!dirty&&!draftCode)$('#ds').textContent='Application draft'}
 $('#copyDraft').onclick=async()=>{input.select();try{await navigator.clipboard.writeText(input.value);msg.textContent='Code copied.'}catch{msg.textContent='Select the code and copy it manually.'}}
 $('#draftForm').onsubmit=async e=>{
  e.preventDefault();if(busy)return
  const code=input.value.trim(),keep=$('#remember').checked
  if(draftMode==='saved'){
   if(keep&&!rememberCode(draftCode)){msg.textContent='Device storage unavailable. Copy the code, then untick Remember.';return}
   if(!keep&&remembered()===draftCode)rememberCode('')
   box.close();return
  }
  locked(true);msg.textContent='Opening…'
  try{
   const {id,key}=await draftKey(code),r=await draftRequest({action:'draft-open',id})
   const bytes=from64(r.payload)
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
   const record=JSON.parse(new TextDecoder().decode(plain))
   if(!record.d||!Number.isInteger(record.step)||record.step<0||record.step>6)throw Error('Invalid application.')
   if(dirty&&!confirm('Replace unsaved changes with the saved draft?')){msg.textContent='';return}
   d=Object.fromEntries(every.filter(([k])=>Object.hasOwn(record.d,k)).map(([k])=>[k,String(record.d[k]).slice(0,1400)]))
   submitted=false;consent=false;v={};checks={};notes='';demo=!!record.demo
   draftCode=code;revision=r.revision;expires=until(r.expires);dirty=false
   if(keep)rememberCode(code);else if(remembered()===code)rememberCode('')
   restoreFlow(record);box.close();if(!record.step&&confirmed)success();else go(record.step)
  }catch(err){msg.textContent=err.message||'Unable to resume. Check your code and try again.'}
  finally{locked(false)}
 }
 window.addEventListener('beforeunload',e=>{if(dirty&&!submitted){e.preventDefault();e.returnValue=''}})
}
