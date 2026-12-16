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
