const to64=b=>btoa(String.fromCharCode(...b)),from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function api(data){
 let r=await fetch('/api/cases',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!r.ok)throw Error('Storage unavailable or case expired.')
 return r.json()
}
async function storeCase(){
 const b=$('#store'),msg=$('#caseMessage');b.disabled=true
 try{
 const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt'])
 const text=JSON.stringify({d,v,checks,notes,demo,refNo,files})
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text))
 if(body.byteLength>2770000)throw Error('Too large')
 const payload=pack(new Uint8Array(await new Blob([iv,body]).arrayBuffer()))
 const {id}=await api({action:'save',payload})
 msg.textContent='Snapshot saved. Copy this private code now. Anyone with it can read this example for seven days.'
 $('#caseCode').value=id+'.'+to64(raw);$('#caseCode').focus();$('#caseCode').select()
 }catch{msg.textContent='Could not save. Check the connection and database configuration. Your example remains in this tab.'}
 finally{b.disabled=false}
}
async function openCase(){
 let msg=$('#caseMessage')
 try{
 const [id,pass]=$('#caseCode').value.trim().split('.')
 if(!pass||pass.length!==44)throw Error()
 const key=await crypto.subtle.importKey('raw',from64(pass),'AES-GCM',false,['decrypt'])
 const data=from64((await api({action:'open',id})).payload)
 const record=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12))))
 const values=Object.fromEntries(every.map(([k])=>[k,String(record.d[k]??'').slice(0,1400)]))
 const prev=d;d=values
 if(missing().length){d=prev;throw Error()}
 if(Object.keys(prev).length&&!confirm('Replace the current form with the saved example?')){d=prev;return}
 v=matrix.map((_,j)=>record.v?.[j]===true);checks=verify.map((_,j)=>record.checks?.[j]===true)
 clearDraft();restoreFlow(record);last=0;notes=String(record.notes||'').slice(0,3000);demo=true;submitted=true;consent=true;go(7)
 }catch{msg.textContent='Unable to open this example. Check the private code, connection and seven-day expiry.'}
}
function storage(){return '<details class="storage"><summary>Saved examples · Open or save</summary><p>Use invented details only. Each save creates a separate encrypted copy, accessible for seven days. Keep its code private. There is no public list.</p><label>Private case code<input id=caseCode autocomplete=off spellcheck=false></label><div class="row actions"><button class=link onclick="openCase()">Open case</button>'+(submitted?'<button class=primary id=store onclick="storeCase()">Save snapshot</button>':'')+'</div><p id=caseMessage role=status></p></details>'}
async function report(){
 const pdf=await PDFLib.PDFDocument.create(),regFont=await pdf.embedFont('Helvetica'),bold=await pdf.embedFont('Helvetica-Bold')
 const navy=PDFLib.rgb(.01,.17,.41),blue=PDFLib.rgb(.03,.32,.73),white=PDFLib.rgb(1,1,1)
 let page,y
 function write(t,x,h,size=11,f=regFont,col=navy,max=515){
 let s=String(t).normalize('NFKD').replace(/[^ -~]/g,' ')
 while(f.widthOfTextAtSize(s,size)>max)s=s.slice(0,-1)
 page.drawText(s,{x,y:h,font:f,size,color:col})
 }
 function start(title){
 page=pdf.addPage([595,842]);page.drawRectangle({x:0,y:748,width:595,height:94,color:navy})
 write('PAHANG   i-PROGRESS     /     MSME PILOT',36,808,11,bold,white)
 write(title,36,770,23,bold,white)
 write('FICTIONAL DATA   /   NO OFFICIAL DECISION      '+new Date().toISOString().slice(0,10)+'       PAGE '+pdf.getPageCount(),36,24,9,bold,blue)
 y=720
 }
 function line(t,s=11,f=regFont,col=navy){
 let row=''
 for(let word of String(t).split(/\s+/)){
 for(let part of word.match(/.{1,56}/g)||[]){
 let z=(row+' '+part).trim()
 if(f.widthOfTextAtSize(z.replace(/[^ -~]/g,' '),s)>515){if(y<55)start('Review continued');write(row,36,y,s,f,col);y-=s+5;row=part}else row=z
 }}
 if(y<55)start('Review continued');write(row,36,y,s,f,col);y-=s+7}
 start('Business readiness assessment')
 line(d.name,16,bold);line(d.ssm+'    /    '+d.district+'    /    Request '+rm(num('ask')))
 line('Score   '+score()+' / 100     |     '+$('#result .score div:last-child b').textContent,16,bold,blue)
 line('Below 65: build evidence. 65-84: clarify gaps. 85-100: manual referral after checks.')
 y-=8
 for(let category of new Set(matrix.map(m=>m[0]))){
 let list=matrix.map((m,j)=>[...m,j]).filter(m=>m[0]===category)
 line(category+'    '+list.reduce((s,m)=>s+(v[m[3]]?m[1]:0),0)+' / '+list.reduce((s,m)=>s+m[1],0),12,bold,blue)
 for(let [,points,t,j] of list)line((v[j]?'[x]  ':'[  ]  ')+t+'  ('+points+' pts)',10)
 }
 line('Checks before referral',13,bold,blue);verify.forEach((x,j)=>line((checks[j]?'[x]  ':'[  ]  ')+x))
 start('Cash flow and reviewer notes');line('Monthly forecast in RM',15,bold)
 const rows=calc()
 ;[['Month','Sales','Payment','After bills','Sales -20%','Sales -30%'],...rows.map(r=>[r[0],...[r[2],...r.slice(4)].map(v=>v.toFixed(2))])].forEach((r,j)=>{r.forEach((s,k)=>write(s,[36,89,183,274,368,463][k],y,10,j?regFont:bold,j?navy:blue,88));y-=19})
 line('Illustrative six monthly payments, 18% annual flat rate. No fees. Same-month collection.',10)
 line('Outstanding questions',13,bold,blue);for(let f of flags().length?flags():['No arithmetic flags. Human review required.'])line('- '+f)
 line('Documents attached: '+Object.keys(files).length+' / 3   |   Registration: '+refNo,11,bold,blue);line('Reviewer notes',13,bold,blue);line(notes||'No notes recorded.')
 const url=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'})),a=document.createElement('a')
 a.href=url;a.download='Pahang_i-Progress_Review.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
