// Both screens share one signup state, and no private settings are sent to
// the browser. Only the Worker can deliver a notification.
const forms=[...document.querySelectorAll('form[data-signup]')];
const show=(form,message,kind='')=>{
  const status=form.querySelector('.signup-status');
  status.textContent=message;status.dataset.kind=kind;
};
const controls=(form,disabled)=>{ form.querySelector('input[type=email]').disabled=disabled;form.querySelector('button[type=submit]').disabled=disabled; };
let ready=false,busy=false,subscribed=false;
for(const form of forms){
  controls(form,true);
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!ready||busy||subscribed||!form.reportValidity())return;
    const input=form.querySelector('input[type=email]');
    const email=input.value.trim();
    const company=form.querySelector('input[name=company]').value;
    busy=true;
    forms.forEach(f=>{controls(f,true);show(f,'Signing up…')});
    try {
      const response=await fetch('/api/signup',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email,source:form.dataset.signup,consent:true,company}),
        credentials:'same-origin'
      });
      const result=await response.json().catch(()=>null);
      if(!response.ok||result?.ok!==true)throw Error(result?.message||'Please try again in a moment.');
      subscribed=true;
      forms.forEach(f=>{f.reset();f.querySelector('.signup-fields').hidden=true;show(f,'Thanks! You are signed up for game updates.','success')});
    }catch(error){
      forms.forEach(f=>show(f,error instanceof Error?error.message:'Please try again.','error'));
    }finally{
      busy=false;
      if(!subscribed)forms.forEach(f=>controls(f,!ready));
    }
  });
}
fetch('/api/signup',{credentials:'same-origin',cache:'no-store'})
  .then(r=>r.ok?r.json():null)
  .then(data=>{
    ready=data?.ready===true;
    forms.forEach(form=>{
      controls(form,!ready);
      show(form,ready?'':'Signups will open soon.');
    });
  })
  .catch(()=>forms.forEach(form=>show(form,'Signups are temporarily unavailable.')));
