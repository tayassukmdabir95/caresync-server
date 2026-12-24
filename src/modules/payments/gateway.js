import {problem} from "../../lib/domain.js";
const origin="https://sandbox.sslcommerz.com";
export function paymentConfig(){
 const storeId=process.env.SSLCOMMERZ_STORE_ID?.trim(),password=process.env.SSLCOMMERZ_STORE_PASSWORD?.trim(),base=process.env.API_BASE_URL?.replace(/\/$/,"");
 if(process.env.SSLCOMMERZ_SANDBOX!=="true"||!storeId||!password||!base||!URL.canParse(base))throw problem(503,"SSLCommerz sandbox is not configured.");
 const url=new URL(base);
 if(url.username||url.password||url.pathname!=="/"||url.search||url.hash||!(url.protocol==="https:"||url.protocol==="http:"&&["localhost","127.0.0.1"].includes(url.hostname)))throw problem(503,"Set API_BASE_URL to the backend origin.");
 return {storeId,password,base};
}
export function gatewayUrl(value){
 if(typeof value!=="string"||!URL.canParse(value)||new URL(value).origin!==origin||new URL(value).username||new URL(value).password)throw problem(502,"Invalid sandbox gateway redirect.");
 return value;
}
export function sessionPayload(payment,cfg){
 const callback=kind=>cfg.base+"/api/payments/callback/"+kind;
 return new URLSearchParams({
  store_id:cfg.storeId,store_passwd:cfg.password,total_amount:String(payment.amount),currency:"BDT",tran_id:payment.tranId,
  success_url:callback("success"),fail_url:callback("fail"),cancel_url:callback("cancel"),ipn_url:callback("ipn"),
  product_name:"CareSync sandbox consultation",product_category:"Healthcare demo",product_profile:"non-physical-goods",shipping_method:"NO",num_of_item:"1",
  cus_name:"CareSync Test Patient",cus_email:"patient@example.test",cus_add1:"Demo only",cus_city:"Dhaka",cus_state:"Dhaka",cus_postcode:"1200",cus_country:"Bangladesh",cus_phone:"01700000000"
 });
}
export async function createGatewaySession(payment,cfg=paymentConfig()){
 try{
  const response=await fetch(origin+"/gwprocess/v4/api.php",{method:"POST",body:sessionPayload(payment,cfg),redirect:"error",signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  if(!response.ok||data.status!=="SUCCESS")throw problem(502,"Sandbox checkout could not be initiated. Check your sandbox settings.");
  return gatewayUrl(data.GatewayPageURL);
 }catch(e){if(e.status===502)throw e;throw problem(502,"Could not reach the payment sandbox.")}
}
