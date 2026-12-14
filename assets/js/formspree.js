// Bundled only by the production builder. Testing hosts never submit.
const endpoint='https://formspree.io/f/xqeoydbn';
export function envelope(req,message){
 return {message, email:req.details.email, company:req.details.company,
   contact_person:req.details.person, country:req.details.country,
   phone:req.details.phone||'',material:req.items.map(i=>i.values.material||i.name).join(', '),
   _subject:req.type==='rfq'?'Z7RAYS | RFQ':'Z7RAYS | Contact',
   request_id:req.request_id, language:req.locale, consent_version:req.consent_version};
}
export async function submit(body){
 if(!['https://www.z7rays.com','https://z7rays.com'].includes(location.origin))throw Error('local');
 const response=await fetch(endpoint,{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/json'},
  body:JSON.stringify(body),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(19000)});
 if(!response.ok)throw Error('rejected');
 const result=await response.json();
 if(result.errors?.length || result.ok===false || result.error)throw Error('rejected');
 return {status:200,accepted:true,request_id:body.request_id};
}
