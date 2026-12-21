/** Independently solved reference values, kept separate from implementation. */
export const CASES = [
  {id:'S1', category:'stress', name:'Mixed biaxial stress',
    input:{sx:80,sy:20,txy:30,theta:30},
    expected:{s1:92.4264068712,s2:7.5735931288,tauMax:42.4264068712,principalAngle:22.5,sigmaTheta:90.9807621135,tauTheta:-10.9807621135}},
  {id:'S2', category:'stress', name:'Pure shear',
    input:{sx:0,sy:0,txy:40,theta:45},
    expected:{s1:40,s2:-40,tauMax:40,principalAngle:45,sigmaTheta:40,tauTheta:0}},
  {id:'R1', category:'rosette', name:'Rectangular rosette',
    input:{type:'rectangular',a:400,b:350,c:100,E:200,nu:0.3},
    expected:{ex:400,ey:100,gxy:200,eps1:430.2775637732,eps2:69.7224362268,principalAngle:16.845033763,s1:99.1635812398,s2:43.6935616173}},
  {id:'R2', category:'rosette', name:'Delta rosette',
    input:{type:'delta',a:300,b:150,c:0,E:70,nu:0.33},
    expected:{ex:300,ey:0,gxy:173.2050807569,eps1:323.2050807569,eps2:-23.2050807569,principalAngle:15,s1:24.787698673,s2:6.5555849091}},
];
export function checkResults(caseInfo, actual) {
  return Object.entries(caseInfo.expected).map(([key,expected]) => {
    const computed = actual[key];
    const tolerance = Math.max(1e-6,Math.abs(expected)*1e-7);
    return {key,expected,computed,error:Math.abs(computed-expected),pass:Math.abs(computed-expected)<=tolerance};
  });
}
