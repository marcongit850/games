const dialog=document.getElementById('aboutDialog');
let opener;
for(const button of document.querySelectorAll('[data-open-about]')) {
  button.addEventListener('click',()=>{
    if(dialog.open)return;
    opener=button;
    dialog.scrollTop=0;
    dialog.showModal();
  });
}
dialog.querySelector('.about-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
});
dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
