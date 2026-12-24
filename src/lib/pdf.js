// A small text-only PDF generator using built-in PDF fonts. No external dependencies.
const ascii=value=>String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^\x20-\x7e\n]/g,"?");
const escape=value=>ascii(value).replace(/[\\()]/g,"\\$&");
export function textPdf(title,lines){
 const wrapped=lines.flatMap(line=>ascii(line).split("\n").flatMap(row=>row.match(/.{1,86}(?:\s|$)|.{1,86}/g)||[""]));
 const pages=[];for(let i=0;i<Math.max(wrapped.length,1);i+=42)pages.push(wrapped.slice(i,i+42));
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
 const refs=[];
 for(const [idx,page] of pages.entries()){
  const pageId=objects.length+1,streamId=pageId+1;refs.push(pageId+" 0 R");
  const text=["0.05 0.32 0.29 rg","BT /F1 22 Tf 44 787 Td (CareSync) Tj ET","BT /F1 15 Tf 44 754 Td ("+escape(title)+") Tj ET","0.1 0.1 0.1 rg","BT /F1 10 Tf 44 724 Td 15 TL",...page.map(line=>"("+escape(line)+") Tj T*"),"ET","BT /F1 9 Tf 44 35 Td (Page "+(idx+1)+" of "+pages.length+") Tj ET"].join("\n");
  objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents "+streamId+" 0 R >>","<< /Length "+Buffer.byteLength(text)+" >>\nstream\n"+text+"\nendstream");
 }
 objects[1]="<< /Type /Pages /Count "+pages.length+" /Kids ["+refs.join(" ")+"] >>";
 let pdf="%PDF-1.4\n";const offsets=[0];
 for(const [i,obj] of objects.entries()){offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+" 0 obj\n"+obj+"\nendobj\n"}
 const start=Buffer.byteLength(pdf);pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(x=>String(x).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n";
 return Buffer.from(pdf);
}
