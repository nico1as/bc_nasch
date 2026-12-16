import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {TextDecoder,TextEncoder} from 'node:util';
const read=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8');
const src=read('./wow.html').split('<script>')[1].split('</script>')[0];
new Function(src);
const raw=read('./test.mjs').match(/const christmas='([a-f0-9]+)'/)[1];
const context={TextDecoder,TextEncoder,Uint8Array,DataView,Intl,AbortController,crypto:crypto.webcrypto,
  setTimeout,clearTimeout,console};
vm.createContext(context);
const {locateBlock,frame,parseRaw,verifyDestinations,annotations,computeTxid,neighbors,rawBlock,SPAN,EXAMPLE}=vm.runInContext(
  src.slice(0,src.indexOf('let serial='))+'\n;({locateBlock,frame,parseRaw,verifyDestinations,annotations,computeTxid,neighbors,rawBlock,SPAN,EXAMPLE})',context);
const before='0100000001'+'ab'.repeat(32)+'00000000'+'00'+'ffffffff'+'01'+'1027000000000000'+'fd9001'+'ac'.repeat(400)+'00000000';
const after=before.replace('abababab','12345678');
const block=Buffer.from('00'.repeat(80)+'03'+before+raw+after,'hex');
const parsed=parseRaw(raw);
const output=await verifyDestinations(parsed,[{},{}]);
const ann=annotations(parsed,output,'');
const info=locateBlock(block,parsed.b);
assert.equal(info.index,1);
assert.equal(info.count,3);
assert.equal(info.at,81+before.length/2);
assert.throws(()=>locateBlock(block.slice(0,-1),parsed.b));
assert.throws(()=>locateBlock(block,parsed.b.slice(2)));
const f=frame({parsed,block:{...info,bytes:block},ann},ann.payments[0],ann.messages[0]);
assert.equal(f.end-f.start,SPAN);
assert.equal(f.txStart-f.start,276);
assert.equal(f.end-f.txEnd,274);
assert.equal(f.partial,false);
assert.equal((f.signal.start-f.start)%16,0);
assert.deepEqual(block.slice(f.txStart,f.txEnd).toString('hex'),raw);
assert.equal(block.slice(f.signal.start,f.signal.end).toString(),'Merry Christmas!');
assert.equal(ann.payments[0].addr,'bc1qzwr273rymn88lan37uuqh78va02nlfm5ad4h6s');
assert.equal(ann.payments[0].value,2994);
for(const [i,hex] of [before,after].entries()){
  const data=parseRaw(hex);
  const pos=locateBlock(block,data.b);
  const test=frame({parsed:data,block:{...pos,bytes:block},ann:{ranges:[]}});
  assert.equal(pos.index,i?2:0);
  assert.ok(test.start>=0&&test.end<=block.length&&test.start<=pos.at&&test.end>=pos.at+data.b.length);
}
const sample={tx:{status:{block_hash:'ff'.repeat(32)},txid:EXAMPLE},parsed};
const single=frame({parsed,block:{bytes:parsed.b,at:0},ann},ann.payments[0],ann.messages[0]);
assert.equal(single.end-single.start,218);
const ids=await Promise.all([before,raw,after].map(str=>computeTxid(parseRaw(str).core)));
assert.equal(ids[1],EXAMPLE);
context.fetch=async url=>({ok:true,json:async()=>ids,text:async()=>[before,raw,after][ids.indexOf(url.split('/').at(-2))],
  arrayBuffer:async()=>block});
const hash=await computeTxid(block.slice(0,80));
const direct=await rawBlock({base:'',name:'test'},hash,parsed.b);
assert.equal(direct.at,info.at);
await assert.rejects(rawBlock({base:''},'12'.repeat(32),parsed.b),/incohérent/);
const alt=await neighbors(sample);
assert.equal(alt.absolute,false);
assert.deepEqual(Buffer.from(alt.bytes),block.slice(81));
assert.equal(alt.at,before.length/2);
console.log('PASS  /  Block boundaries, header, first and last TX, adjacent TXIDs, 768 bytes, 16-column alignment, isolated TX.');
