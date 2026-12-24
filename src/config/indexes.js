export async function ensureIndexes(db) {
  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("users").createIndex({ googleSub: 1 }, { unique: true, sparse: true });
  await db.collection("users").createIndex({role:1,status:1,verificationStatus:1,verified:1,"application.department":1});
  await db.collection("departments").createIndex({ slug: 1 }, { unique: true });
  await db.collection("clinics").createIndex({ slug: 1 }, { unique: true });
  await db.collection("supportTickets").createIndex({referenceHash:1},{unique:true});
  await db.collection("supportTickets").createIndex({status:1,createdAt:-1});
  await db.collection("slots").createIndex({doctorId:1,startAt:1,endAt:1});
  await db.collection("appointments").createIndex({patientId:1,createdAt:-1});
  await db.collection("appointments").createIndex({doctorId:1,startAt:1});
  await db.collection("appointments").createIndex({slotId:1,status:1});
  await db.collection("payments").createIndex({appointmentId:1},{unique:true});
  await db.collection("payments").createIndex({tranId:1},{unique:true});
  await db.collection("payments").createIndex({validationId:1},{unique:true,sparse:true});
  await db.collection("payments").createIndex({patientId:1,createdAt:-1});
  await db.collection("favorites").createIndex({patientId:1,doctorId:1},{unique:true});
  await db.collection("reviews").createIndex({appointmentId:1},{unique:true});
  await db.collection("reviews").createIndex({doctorId:1,createdAt:-1});
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}
