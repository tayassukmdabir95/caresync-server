import test from "node:test";
import assert from "node:assert/strict";
import {reviewInput} from "../src/modules/reviews/reviews.service.js";
test("review rating is a whole 1-5 and ignores injected identities",()=>{assert.deepEqual(reviewInput({rating:5,comment:"  Good  ",patientId:"fake"}),{rating:5,comment:"Good"});for(const rating of [0,6,2.3,"5",null])assert.throws(()=>reviewInput({rating}),{status:400});assert.throws(()=>reviewInput({rating:5,comment:"x".repeat(501)}),{status:400})});
