import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];
const context={console,TextDecoder,TextEncoder,crypto:crypto.webcrypto,Uint8Array,DataView,Intl,AbortController,setTimeout,clearTimeout,fetch};
vm.createContext(context);
// The UI event handlers are excluded; the parser runs exactly as shipped.
vm.runInContext(js.slice(0,js.indexOf("$('searchForm').addEventListener")),context);
const result=await vm.runInContext(`(async()=>{
 const payload=new TextEncoder().encode('Joyeux Noël 2026 !\\nPapa');
 const script='6a'+payload.length.toString(16).padStart(2,'0')+hx(payload);
 const input='11'.repeat(32)+'0000000000ffffffff';
 const payment='801a0600000000001976a9147680adec8eabcabac676be9e83854ade0bd22cdb88ac';
 const output='0000000000000000'+(script.length/2).toString(16).padStart(2,'0')+script;
 const raw='0200000001'+input+'02'+payment+output+'00000000';
 const parsed=parseRaw(raw);
 const segwit='02000000000101'+input+'02'+payment+output+'01010100000000';
 const parsedWitness=parseRaw(segwit);
 return {message:utf8(parsed.out[1].data.chunks[0].bytes), amount:parsed.out[0].value, outputs:parsed.no,
  id:await computeTxid(parsed.core), witnessId:await computeTxid(parsedWitness.core), raw,
  pushdata:utf8(pushes(hexBytes('6a4c03414243')).chunks[0].bytes), badText:utf8(hexBytes('ff')),
  validAddress:addressPattern.test('1BoatSLRHtKNngkdXEeobR76b53LETtpyT')};
})()`,context);
assert.equal(result.message,'Joyeux Noël 2026 !\nPapa');
assert.equal(result.amount,400000);
assert.equal(result.outputs,2);
assert.equal(result.witnessId,result.id);
assert.equal(result.pushdata,'ABC');
assert.equal(result.badText,null);
assert.equal(result.validAddress,true);
const expected=crypto.createHash('sha256').update(crypto.createHash('sha256').update(Buffer.from(result.raw,'hex')).digest()).digest().reverse().toString('hex');
assert.equal(result.id,expected);
assert.throws(()=>vm.runInContext("parseRaw('0200000001')",context));
console.log('PASS — raw parser, legacy/SegWit TXID, 400000 sats, UTF-8 OP_RETURN, PUSHDATA, invalid bytes and truncated transactions.');

// QR matrix compared to an independent Model 2 encoder, same version, level and mask.
const matrix=vm.runInContext("qrMatrix('https://nico1as.github.io/bc_nasch/#tx=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&address=1BoatSLRHtKNngkdXEeobR76b53LETtpyT')",context);
assert.equal(crypto.createHash('sha256').update(Buffer.from(matrix.flat())).digest('hex'),'9bf5ffe2320a7a04ef20645f71c8b0b245ab397fa642463b13357423a7096f69');
assert.throws(()=>vm.runInContext("qrMatrix('x'.repeat(272))",context));
console.log('PASS — QR version 10-L, 57 × 57 modules.');

// Same script structure and byte offsets as the Christmas example. Synthetic
// input and witness data keep the tests independent of all network providers.
const prefix='02000000000101'+'aa'.repeat(32)+'0000000000ffffffff';
const witness='01010100000000';
const greeting='4d65727279204368726973746d617321';
const op='00'.repeat(8)+'126a10'+greeting;
const payment='b20b000000000000160014'+'ab'.repeat(20);
const fixture=prefix+'02'+op+payment+witness;
const samples=vm.runInContext(`(()=>{
  const parsed=parseRaw('${fixture}');
  const ann=annotations(parsed,[{},{scriptpubkey_address:'target'}],'');
  return ann.ranges.map(r=>[r.field,r.start,r.end,hx(parsed.b.slice(r.start,r.end))]);
})()`,context);
assert.deepEqual(JSON.parse(JSON.stringify(samples)),[
 ['message',60,76,greeting],['value',76,84,'b20b000000000000'],['target',87,107,'ab'.repeat(20)]
]);
const change='801a060000000000225120'+'fa'.repeat(32);
const multi=prefix+'03'+payment+op+change+witness;
const selected=vm.runInContext(`(()=>{
  const parsed=parseRaw('${multi}');
  return annotations(parsed,[{scriptpubkey_address:'change'},{},{scriptpubkey_address:'card'}],'card')
})()`,context);
assert.equal(selected.payments.length,1);
assert.equal(selected.payments[0].value,400000);
assert.equal(selected.payments[0].target.type,'Taproot · clé de sortie');
assert.equal(selected.messages[0].text,'Merry Christmas!');
assert.equal(selected.ranges.filter(r=>r.field==='value').length,1);
assert.equal(selected.ranges.find(r=>r.field==='value').i,2);
assert.equal(selected.payments[0].target.end-selected.payments[0].target.start,32);
assert.throws(()=>vm.runInContext("pushes(hexBytes('6a4c02ff'))",context));
const r1=vm.runInContext("annotations(parseRaw('"+result.raw+"'),[{},{}],'')",context);
assert.equal(r1.payments[0].target.start,59);
assert.equal(r1.messages[0].text,'Joyeux Noël 2026 !\nPapa');
console.log('PASS — raw offsets, cross-row value, P2PKH, P2WPKH, Taproot, change isolation.');
