import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];
const context={console,URL,URLSearchParams,btoa,atob,TextDecoder,TextEncoder,crypto:crypto.webcrypto,Uint8Array,DataView,Intl,AbortController,setTimeout,clearTimeout,fetch};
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

// Real mainnet transaction in block 980291. The amount straddles the 0x50 boundary.
const christmas='020000000001011a4b9656fd90271b105ced75615453fe0c71205dff28e773ed801adf688ab4870000000000ffffffff020000000000000000126a104d65727279204368726973746d617321b20b0000000000001600141386af4464dcce7ff671f7380bf8ecebd53fa7740247304402200ef46f11dd90e213dd4d403b099107c3b8ae9c5528a69807065c7f2e10c80af002205bafa1ef1df591da66dbcc2730825a7bbb6f59b909a00247ed96ec131791f8e0012102bf4241b0ae6eee0ff27e7662d38b65eaa98b011cd9bb5dc56cfcec26a8fa278f00000000';
const recipient='bc1qzwr273rymn88lan37uuqh78va02nlfm5ad4h6s';
const real=vm.runInContext("parseRaw('"+christmas+"')",context);
context.real=real;
assert.equal(real.b.length,218);
assert.equal(await vm.runInContext('computeTxid(real.core)',context),'144a014b96a7c359320ffbf01879c621d28a5a5a49eea040b9e4f2d6b3ba5916');
const verified=await vm.runInContext('verifyDestinations(real,[{},{}])',context);
assert.equal(verified[1].scriptpubkey_address,recipient);
context.verified=verified;
const ann=vm.runInContext("annotations(real,verified,'"+recipient+"')",context);
assert.equal(ann.payments[0].value,2994);
assert.equal(ann.payments[0].i,1);
assert.deepEqual(Array.from(ann.ranges,r=>[r.field,r.start,r.end,christmas.slice(2*r.start,2*r.end)]),[
  ['message',60,76,greeting],['value',76,84,'b20b000000000000'],['target',87,107,'1386af4464dcce7ff671f7380bf8ecebd53fa774']
]);
await assert.rejects(vm.runInContext("verifyDestinations(real,[{},{scriptpubkey_address:'bc1qsq7fzlxt2gxlg3cs44prdffhdlacygzjrux767'}])",context),/incohérente/);
// Address vectors including BIP 350 native witness, Base58Check and nonstandard outputs.
for(const [script,addr] of [
  ['0014751e76e8199196d454941c45d1b3a323f1433bd6','bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'],
  ['512079be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798','bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0'],
  ['76a9147680adec8eabcabac676be9e83854ade0bd22cdb88ac','1BoatSLRHtKNngkdXEeobR76b53LETtpyT'],
  ['a914'+'00'.repeat(20)+'87','31h1vYVSYuKP6AhS86fbRdMw9XHieotbST'],
  ['6a0101',''],['51','']
])assert.equal(await vm.runInContext("scriptAddress({start:0,script:hexBytes('"+script+"')})",context),addr);
console.log('PASS — Christmas mainnet TXID, 2994 sats, raw destination, address mismatch, Bech32 / Bech32m / Base58Check.');

// A draft is a data-carrier script, never a transaction or a payment.
for(const [size,prefix] of [[1,'6a01'],[75,'6a4b'],[76,'6a4c4c'],[80,'6a4c50'],[85,'6a4c55'],[255,'6a4cff'],[256,'6a4d0001']]){
 const draft=vm.runInContext("draftScript('x'.repeat("+size+"))",context);
 assert.equal(draft.size,size);
 assert.equal(Buffer.from(draft.b).toString('hex'),prefix+'78'.repeat(size));
 assert.equal(draft.out[0].data.chunks[0].bytes.length,size);
}
assert.throws(()=>vm.runInContext("draftScript('')",context));
const textSample='école à Noël — café 1234 🌍, bonne journée !';
context.textSample=textSample;

assert.equal(vm.runInContext('draftEncoding(textSample)',context),'UTF-8');
assert.equal(vm.runInContext("draftEncoding('A\\nB')",context),'UTF-8');
assert.equal(vm.runInContext("asciiText(hexBytes('4ec3ab6c2000ff'))",context),'N··l ··');
context.card='bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4';
for(const size of [1,74,75,76,77,80,249,250,255,256,65535]){
  const msg=("You're here :-) 2026! ".repeat(Math.ceil(size/20))).slice(0,size);
  context.msg=msg;
  const g=vm.runInContext("giftData(msg,'400000',card)",context);
  assert.equal(g.encoding,'ASCII');
  assert.equal(Buffer.from(g.program).toString('hex'),'751e76e8199196d454941c45d1b3a323f1433bd6');
  context.g=g;
  const layout=vm.runInContext('giftLayout(g)',context);
  const bytes=layout.bytes;
  const [messageRange,valueRange,targetRange]=layout.ranges;
  assert.equal(bytes.filter(b=>b===null).length,36);
  assert.equal(Buffer.from(bytes.slice(messageRange.start,messageRange.end)).toString('ascii'),msg);
  assert.equal(Buffer.from(bytes.slice(valueRange.start,valueRange.end)).toString('hex'),'801a060000000000');
  assert.deepEqual(Array.from(bytes.slice(targetRange.start,targetRange.end)),Array.from(g.program));
  // Insert a test input in memory only, to check every field against the actual parser.
  context.stub=Buffer.from(bytes.map(b=>b===null?0xaa:b)).toString('hex');
  const parsed=vm.runInContext('parseRaw(stub)',context);
  assert.equal(parsed.out[1].value,400000);
  assert.equal(parsed.out[1].valueStart,valueRange.start);
  assert.equal(parsed.out[0].data.chunks[0].bytes.length,size);
  assert.equal(parsed.out[0].start+parsed.out[0].data.chunks[0].start,messageRange.start);
  assert.equal(parsed.out[1].start+2,targetRange.start);
}
assert.equal(vm.runInContext("giftLayout(giftData('ok','','')).bytes.filter(x=>x===null).length",context),64);
assert.equal(vm.runInContext("giftData('text','1',card.toUpperCase()).address",context),context.card);
assert.equal(vm.runInContext("giftData('text','1','').program",context),null);
for(const value of ['0','-1','1e9','9000000000000000','abc','0.001']){
  context.bad=value;
  assert.throws(()=>vm.runInContext("giftData('OK',bad,'')",context),/montant/);
}
for(const address of [context.card.slice(0,-1)+'x','bC1'+context.card.slice(3),'bc1q','not an address']){
  context.badAddress=address;
  assert.throws(()=>vm.runInContext("giftData('OK','1',badAddress)",context),/adresse/i);
}
console.log('PASS — Layout offsets, ASCII and UTF-8, unavailable fields, amount validation and address checksum.');

for(const size of [1,75,76,78,249,250,256]){
  context.size=size;
  const sim=vm.runInContext("simulationData(giftData('x'.repeat(size),'400000',''))",context);
  assert.equal(sim.simulation,true);
  assert.equal(sim.fields.sim,'1');
  assert.match(sim.raw,/^[a-f0-9]+$/);
  assert.equal(sim.parsed.ni,1);
  assert.equal(sim.parsed.no,2);
  assert.equal(sim.raw.slice(2*39,2*43),'ffffffff');
  assert.equal(sim.ann.messages[0].text,'x'.repeat(size));
  assert.equal(sim.ann.payments[0].addr,'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx');
  assert.equal(sim.ann.payments[0].value,400000);
  const val=sim.ann.ranges.find(x=>x.field==='value');
  assert.equal(sim.raw.slice(val.start*2,val.end*2),'801a060000000000');
  const target=sim.ann.ranges.find(x=>x.field==='target');
  assert.equal(sim.raw.slice(target.start*2,target.end*2),'751e76e8199196d454941c45d1b3a323f1433bd6');
  if(size===78){
    assert.equal(sim.raw.slice(116,122),'6a4c4e');
    assert.equal(sim.parsed.b.length,282);
    assert.deepEqual(Array.from(sim.ann.ranges,r=>[r.start,r.end]),[[61,139],[139,147],[150,170]]);
  }
}
assert.throws(()=>vm.runInContext("simulationData(giftData('ok','123',card))",context));
assert.throws(()=>vm.runInContext("simulationData(giftData('ok','',''))",context));
console.log('PASS — offline simulation, testnet address, amount and byte ranges.');

for(const text of ['An ASCII greeting! '.repeat(4),'Hello, Noël! 🔔 + & # ?']){
  context.note=text;
  const receiver=vm.runInContext("recipientURL({simulation:true,fields:{message:note,sats:'400000'}},'https://example.org/app/?v=old#message=old')",context);
  assert.equal(new URL(receiver).search,'?r=1');
  assert.ok(!receiver.includes('message=')&&!receiver.includes('Hello')&&!receiver.includes('greeting'));
  context.code=new URLSearchParams(new URL(receiver).hash.slice(1)).get('s');
  const g=vm.runInContext('unpackPreview(code)',context);
  assert.equal(g.text,text);assert.equal(g.amount,400000);
  assert.equal(vm.runInContext("simulationData(unpackPreview(code)).raw===simulationData(giftData(note,'400000','')).raw",context),true);
}
assert.throws(()=>vm.runInContext("unpackPreview('broken')",context));
const verifiedURL=vm.runInContext("recipientURL({txid:'f'.repeat(64),address:card},'https://example.org/')",context);
assert.equal(verifiedURL,'https://example.org/?r=1#tx='+'f'.repeat(64)+'&address='+context.card);
console.log('PASS — QR recipient URLs, unchanged bytes, ASCII, Unicode, invalid input and real TX links.');
