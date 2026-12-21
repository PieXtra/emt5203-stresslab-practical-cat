import test from 'node:test';
import assert from 'node:assert/strict';
import { stressAnalysis, rosetteAnalysis } from '../analysis.mjs';
import { CASES, checkResults } from '../validation.mjs';

for (const c of CASES) test(`${c.id} ${c.name} agrees with independent hand calculation`,()=>{
 const result = c.category === 'stress'
   ? stressAnalysis(c.input.sx,c.input.sy,c.input.txy,c.input.theta)
   : rosetteAnalysis(c.input.type,c.input.a,c.input.b,c.input.c,c.input.E,c.input.nu);
 assert.deepEqual(checkResults(c,result).filter(x=>!x.pass),[]);
});

test('Stress rotation invariants',()=>{
 const x=stressAnalysis(110,-10,20,37);
 assert.ok(Math.abs(x.sigmaTheta+x.sigmaPerpendicular-100)<1e-9);
 assert.ok(Math.abs((x.sigmaTheta-x.average)**2+x.tauTheta**2-x.radius**2)<1e-8);
});
test('Zero stress isotropy has no unique principal direction',()=>{
 const x=stressAnalysis(30,30,0,20);
 assert.equal(x.principalAngle,null); assert.equal(x.tauMax,0);
});
test('Strain stress transformation obeys isotropic proportionality',()=>{
 const x=rosetteAnalysis('rectangular',-100,50,200,210,0.28);
 assert.ok(Math.abs(x.principalAngle-x.principalStressAngle)<1e-8);
 assert.ok(Math.abs(x.reconstructed[1]-50)<1e-8);
});
test('Delta rosette exactly reconstructs three gauge readings',()=>{
 const x=rosetteAnalysis('delta',230,-70,80,75,0.31);
 for (let i=0;i<3;i++)assert.ok(Math.abs(x.reconstructed[i]-[230,-70,80][i])<1e-9);
});
test('Reject invalid elastic properties and non-finite inputs',()=>{
 assert.throws(()=>rosetteAnalysis('delta',1,2,3,0,0.3),RangeError);
 assert.throws(()=>rosetteAnalysis('delta',1,2,3,200,0.5),RangeError);
 assert.throws(()=>stressAnalysis(NaN,0,0,0),RangeError);
});
