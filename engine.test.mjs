import {test} from 'node:test';
import assert from 'node:assert/strict';
import {run,defaults} from './engine.mjs';

test('clean acceleration labels recover the true state coefficients',()=>{
 const r=run({...defaults,noise:0}), law=r.models[2];
 assert.deepEqual(law.indices,[1,2,4]);
 assert(law.weights.every((w,i)=>Math.abs(w+[defaults.stiffness,defaults.damping,defaults.cubic][i])<.0005));
 assert(law.shiftError<.004);
 assert(law.rolloutError<.004);
});

test('changing the intervention does not change model selection or fitted parameters',()=>{
 const x=run(defaults), y=run({...defaults,amplitude:3.1});
 assert.deepEqual(x.models.map(r=>r.weights),y.models.map(r=>r.weights));
 assert.notDeepEqual(x.truthTrace,y.truthTrace);
 assert.notEqual(x.models[0].shiftError,y.models[0].shiftError);
});

test('seeded experiments are repeatable with complete training and evaluation traces',()=>{
 const r=run(defaults);
 assert.deepEqual(r,run(defaults));
 assert.equal(r.trainCount,1200);
 assert.equal(r.validationCount,480);
 assert.equal(r.truthTrace.length,120);
 assert(r.models.every(m=>Number.isFinite(m.inError)&&Number.isFinite(m.shiftError)));
 assert.throws(()=>run({damping:NaN}),/Invalid/);
});
