let refNo='',confirmed=false,files={}
const slots=['Company registration / SSM','Mock identity card','Supplier quotation or other evidence']
function makeRef(){return 'PIP-'+crypto.randomUUID().slice(0,8).toUpperCase()}
function resetFlow(sample=false){refNo=sample?'PIP-DEMO0001':'';confirmed=sample;files={}}
function restoreFlow(r){
 resetFlow()
 if(steps[0].every(valid)&&(r.refNo||r.step>0||r.step==null)){
  refNo=/^PIP-[A-Z0-9]{8}$/.test(r.refNo)?r.refNo:makeRef();confirmed=r.step!==0||!!r.confirmed
 }
 for(let k=0;k<slots.length;k++){
  const f=r.files?.[k]
  if(f&&typeof f.data==='string'&&typeof f.name==='string'&&f.data.length<1333340&&/^[a-zA-Z0-9+/]+={0,2}$/.test(f.data)){
   const raw=from64(f.data)
   if(raw.length<=1000000&&kind(raw))files[k]={name:f.name.slice(0,120),data:f.data,size:raw.length}
  }
 }
}
function kind(a){
 if(a[0]===255&&a[1]===216&&a[2]===255)return 'jpg'
 if(a[0]===137&&a[1]===80&&a[2]===78&&a[3]===71)return 'png'
 if(String.fromCharCode(...a.slice(0,5))==='%PDF-')return 'pdf'
 return ''
}
function pack(bytes){let r='';for(let j=0;j<bytes.length;j+=16000)r+=String.fromCharCode(...bytes.subarray(j,j+16000));return btoa(r)}
function prepareRegistration(){
 const bad=steps[0].find(f=>!valid(f))
 if(bad){advance();return}
 if(!$('#fiction').checked){$('#status').textContent='Confirm that these are sample details.';$('#fiction').focus();return}
 saveDraft(true,true)
}
function success(){
 confirmed=true;i=0;last=0;nav()
 $('#head').textContent='Registration successful'
 $('#sub').textContent='Your business profile has been saved. You can now start the application.'
 $('#panel').innerHTML='<div class=tag>Part 1 complete &nbsp; / &nbsp; Demo registration</div><h2>Business registered</h2><div class=tip>Registration reference &nbsp; <b>'+refNo+'</b><br>'+E(d.name)+' · '+E(d.district)+'</div><p>Registration saves your sample profile. It does not verify your identity, register a company with SSM or approve funding.</p><div class="row actions"><button class=link onclick="go(0)">Edit registration</button><button id=startApp class=primary onclick="go(1)">Start application →</button></div><section><h3>Return later</h3><p>Keep this resume code private. Use it within seven days of the last save. Your registration reference alone cannot reopen the form.</p><label>Resume code<input readonly id=successCode value="'+draftCode+'" onclick="this.select()"></label><button style="margin-top:10px" class=link onclick="showDraft(false)">Copy or remember code</button></section><section><div class=tag>Email preview · No email sent</div><p>To &nbsp; '+E(d.email)+'</p><h3>Registration confirmed · '+refNo+'</h3><p>Hello '+E(d.person)+', your sample business registration for '+E(d.name)+' is complete. Return to Pahang i-Progress and select Resume application to continue. Please keep your resume code and identity documents out of email.</p></section>'
 window.scrollTo(0,0)
}
function nav(){
 const group=i===0?steps[0]:every.slice(steps[0].length)
 const n=group.filter(valid).length
 $('#pct').textContent=n+' / '+group.length
 $('progress').value=100*n/group.length
 $('aside h3').textContent=i===0?'Registration':'Application'
 $('#nav').innerHTML='<button class="'+(i===0?'active':'')+'" onclick="go(0)"><strong>01</strong>Registration<span>'+(refNo?'✓':'')+'</span></button>'+(confirmed&&i!==0?titles.slice(1,7).map((t,k)=>'<button class="'+(k+1===i?'active':'')+'" onclick="go('+(k+1)+')"><strong>2.'+(k+1)+'</strong>'+t+'<span>'+((k===5?submitted:steps[k+1].every(valid))?'✓':'')+'</span></button>').join(''):'<button '+(confirmed?'onclick="go(1)"':'disabled')+'><strong>02</strong>Application</button>')
 $('.side').innerHTML=(confirmed?'<b>'+refNo+'</b><br>Use your resume code to return.':'<b>Two steps</b><br>Register a business first. Once confirmed, prepare the business plan and supporting documents.')+'<br><br>Public demonstration. Use fictional details only.'
}
function docs(edit){
 return '<section id=docs><h3>Supporting documents</h3><p>Optional demonstration. Use dummy files only. Never upload an actual IC or confidential records.</p>'+(edit?'<p>PDF, JPG or PNG · 1 MB each · 2 MB combined. Files upload when you save.</p>':'')+slots.map((t,k)=>'<div class=docline><b>'+t+'</b>'+(files[k]?'<p>'+E(files[k].name)+' · '+Math.ceil(files[k].size/1000)+' KB</p><button class=link onclick="downloadDoc('+k+')">Download sample</button>'+(edit?' &nbsp; <button class=link onclick="removeDoc('+k+')">Remove</button>':''):edit?'<input type=file aria-label="'+t+'" id="file'+k+'" accept=".jpg,.jpeg,.png,.pdf" onchange="attach(this,'+k+')">':'<p>No file attached</p>')+'</div>').join('')+'<p role=status id=fileMsg></p></section>'
}
function fileChange(){
 dirty=true;submitted=false;consent=false;v={};notes='';checks={}
 if($('#consent'))$('#consent').checked=false
 $('#docs').outerHTML=docs(true);draftDirty()
 $('#fileMsg').textContent='Unsaved changes. Select Save draft to store this update.'
}
function removeDoc(k){delete files[k];fileChange()}
async function attach(el,k){
 const f=el.files[0];if(!f)return
 const fail=t=>{el.value='';$('#fileMsg').textContent=t}
 if(f.size>1000000)return fail('Exceeds 1 MB per file.')
 if(Object.values(files).reduce((a,x)=>a+x.size,0)+f.size>2000000)return fail('Exceeds 2 MB total. Remove a file first.')
 locked(true)
 try{
 const a=new Uint8Array(await f.arrayBuffer())
 if(!kind(a))return fail('Choose a valid sample PDF, JPG or PNG.')
 files[k]={name:f.name.slice(0,120),data:pack(a),size:f.size};fileChange()
 }catch{fail('Could not read this file.')}finally{locked(false)}
}
function downloadDoc(k){
 const a=document.createElement('a'),bytes=from64(files[k].data)
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));a.download='Sample-'+(k+1)+'.'+kind(bytes);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function reviewNow(){
 if(missing().length||!consent)return advance()
 if(dirty||!draftCode)await saveDraft(false,false,true)
 if(!dirty&&draftCode)advance()
}
