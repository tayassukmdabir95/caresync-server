import test from "node:test";
import assert from "node:assert/strict";
import {gatewayUrl,sessionPayload} from "../src/modules/payments/gateway.js";
test("SSLCommerz payload uses the stored amount and sandbox callback origin",()=>{
 const p=sessionPayload({amount:800,tranId:"CS-test"},{storeId:"test",password:"secret",base:"https://api.example.test"});assert.equal(p.get("total_amount"),"800");assert.equal(p.get("currency"),"BDT");assert.equal(p.get("success_url"),"https://api.example.test/api/payments/callback/success");assert.equal(p.get("shipping_method"),"NO");
});
test("gateway redirect cannot point to a malicious origin",()=>{
 assert.equal(gatewayUrl("https://sandbox.sslcommerz.com/pay/test"),"https://sandbox.sslcommerz.com/pay/test");assert.throws(()=>gatewayUrl("https://sandbox.sslcommerz.com.evil.test/pay"),{status:502});assert.throws(()=>gatewayUrl("http://sandbox.sslcommerz.com/pay"),{status:502});
});
