import { isProduction } from "./env";
import { logEvent } from "./logger";
export interface MailDeliveryResult { sent: boolean; providerConfigured: boolean; devPreviewUrl?: string }
async function send(to:string,subject:string,html:string,url:string,requestId:string,kind:string):Promise<MailDeliveryResult>{
 const key=process.env.BREVO_API_KEY, from=process.env.MAIL_FROM;
 if(!key||!from){
   if(!isProduction()){console.info(`[DEV MAIL] ${subject} for ${to}: ${url}`);return{sent:false,providerConfigured:false,devPreviewUrl:url}}
   logEvent("warn",`mailer.${kind}_skipped_no_provider`,{requestId,recipientDomain:to.split("@")[1]??"unknown"});
   return{sent:false,providerConfigured:false};
 }
 try{
  const r=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"content-type":"application/json","api-key":key},body:JSON.stringify({sender:{email:from,name:"VyapaarSetu"},to:[{email:to}],subject,htmlContent:html})});
  if(!r.ok) throw new Error(`Brevo ${r.status}`);
  return{sent:true,providerConfigured:true};
 }catch(err){logEvent("error",`mailer.${kind}_failed`,{requestId,message:err instanceof Error?err.message:"unknown"});return{sent:false,providerConfigured:true}}
}
export const sendVerificationEmail=(p:{to:string;verifyUrl:string;requestId:string})=>send(p.to,"Verify your VyapaarSetu email",`<p>Verify your email:</p><p><a href="${p.verifyUrl}">Verify email</a></p>`,p.verifyUrl,p.requestId,"verification");
export const sendPasswordResetEmail=(p:{to:string;resetUrl:string;requestId:string})=>send(p.to,"Reset your VyapaarSetu password",`<p>Reset your password:</p><p><a href="${p.resetUrl}">Reset password</a></p>`,p.resetUrl,p.requestId,"reset");
export const sendInviteEmail=(p:{to:string;inviteUrl:string;requestId:string})=>send(p.to,"Join a VyapaarSetu workspace",`<p>You were invited:</p><p><a href="${p.inviteUrl}">Accept invite</a></p>`,p.inviteUrl,p.requestId,"invite");
