import test from "node:test";
import assert from "node:assert/strict";
import {paymentView,invoicePdf} from "../src/modules/payments/history.service.js";
import {textPdf} from "../src/lib/pdf.js";
test("payment view omits private gateway metadata",()=>{const p=paymentView({_id:"id",appointmentId:"a",tranId:"CS",amount:800,status:"paid",gatewayUrl:"secret",validationId:"secret"});assert.equal(p.gatewayUrl,undefined);assert.equal(p.validationId,undefined)});
test("PDF has valid header, escaped text, and cross-reference offset",()=>{const b=textPdf("Test",["name (test) \\ value"]).toString();assert.ok(b.startsWith("%PDF-1.4"));assert.ok(b.includes("name \\(test\\) \\\\ value"));const offset=Number(b.match(/startxref\n(\d+)/)[1]);assert.equal(b.slice(offset,offset+4),"xref")});
test("receipt renders registration and verified total",()=>{const b=invoicePdf({id:"x",tranId:"CS-x",createdAt:new Date(0),registrationNumber:"DEMO-100",consultationFee:800,additionalFee:0,total:800}).toString();assert.ok(b.includes("DEMO-100"));assert.ok(b.includes("Total paid: BDT 800.00"))});
