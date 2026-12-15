// Public browser key. All private access is enforced by database ownership policies.
const Cloud = (() => {
  const base='https://maocnroahlhxutkjcnzc.supabase.co';
  const key='sb_publishable_cRb_4ajnTmdesntSEXcjyg_r3k-q1YO';
  let session=null;
  try { session=JSON.parse(localStorage.getItem('mf_auth')); } catch {}
  async function request(path,method='GET',body,token) {
    const r=await fetch(base+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
    const data=await r.json().catch(()=>null);
    if(!r.ok) throw new Error(data?.msg||data?.message||data?.error_description||'Connexion impossible. Réessaie plus tard.');
    return data;
  }
  function remember(data){ session={...data,expires_at:Date.now()+data.expires_in*1000};localStorage.setItem('mf_auth',JSON.stringify(session)); }
  async function token(){ if(!session)throw new Error('Connecte-toi pour accéder à tes fiches.');if(session.expires_at<Date.now()+60000)remember(await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token}));return session.access_token; }
  return {
    async callback(){const hash=new URLSearchParams(location.hash.slice(1));if(!hash.has('access_token'))return;const access=hash.get('access_token');const user=await request('/auth/v1/user','GET',null,access);remember({access_token:access,refresh_token:hash.get('refresh_token'),expires_in:Number(hash.get('expires_in')||3600),user});history.replaceState(null,'',location.pathname);},
    get connected(){return !!session},
    async send(email){return request('/auth/v1/otp','POST',{email,create_user:true});},
    async verify(email,code){remember(await request('/auth/v1/verify','POST',{email,token:code,type:'email'}));},
    async load(){const t=await token();await request('/rest/v1/rpc/claim_question_imports','POST',{},t);return request('/rest/v1/test_questions?review_status=eq.verified&select=id,prompt,options,answer,explanation,source_id','GET',null,t);},
    async sources(){return request('/rest/v1/question_sources?select=id,title,expected_pages,expected_questions,status','GET',null,await token());},
    async attempt(q,answer){return request('/rest/v1/test_attempts','POST',{user_id:session.user.id,question_id:q.id,selected_answer:answer,correct:answer===q.answer},await token());},
    async logout(){try {await request('/auth/v1/logout','POST',{},await token());}finally{session=null;localStorage.removeItem('mf_auth');}}
  };
})();

