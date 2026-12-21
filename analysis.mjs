/** EMT 5203: engineering calculations. Pure functions, SI-consistent. */
const rad = deg => deg * Math.PI / 180;
const deg = angle => angle * 180 / Math.PI;
const finite = (number, label) => {
  if (typeof number !== 'number' || !Number.isFinite(number)) throw new RangeError(`${label} must be a finite number.`);
};
const cleanZero = n => Math.abs(n) < 1e-11 ? 0 : n;

/** Positive shear on +x face acts toward +y; +theta is CCW from +x to x'.
 * Mohr circle: sigma rightwards; positive tau upwards; CCW physical rotation
 * corresponds to clockwise 2*theta on the circle. Stresses given in MPa. */
export function stressAnalysis(sx, sy, txy, theta = 0) {
  for (const [n, label] of [[sx,'σx'],[sy,'σy'],[txy,'τxy'],[theta,'θ']]) finite(n,label);
  const average = (sx + sy) / 2;
  const halfDifference = (sx - sy) / 2;
  const radius = Math.hypot(halfDifference, txy);
  const angle = rad(theta);
  const sigmaTheta = average + halfDifference * Math.cos(2 * angle) + txy * Math.sin(2 * angle);
  const tauTheta = -halfDifference * Math.sin(2 * angle) + txy * Math.cos(2 * angle);
  const sigmaPerpendicular = sx + sy - sigmaTheta;
  const principalAngle = radius < 1e-12 ? null : deg(Math.atan2(txy, halfDifference)) / 2;
  return {
    sx, sy, txy, theta, average, radius,
    s1: average + radius, s2: average - radius, tauMax: radius,
    principalAngle, secondaryAngle: principalAngle === null ? null : principalAngle + 90,
    maxShearAngle: principalAngle === null ? null : principalAngle + 45,
    sigmaTheta: cleanZero(sigmaTheta), tauTheta: cleanZero(tauTheta),
    sigmaPerpendicular: cleanZero(sigmaPerpendicular),
  };
}

/** Inputs εA, εB, εC in microstrain; E in GPa; v = Poisson ratio.
 * Results strain components in microstrain; stresses in MPa, plane stress. */
export function rosetteAnalysis(type, a, b, c, E, nu) {
  if (type !== 'rectangular' && type !== 'delta') throw new RangeError('Choose rectangular or delta rosette.');
  for (const [n,label] of [[a,'εA'],[b,'εB'],[c,'εC'],[E,'Young’s modulus'],[nu,'Poisson’s ratio']]) finite(n,label);
  if (E <= 0) throw new RangeError('Young’s modulus must be positive.');
  if (nu <= -1 || nu >= 0.5) throw new RangeError('Poisson’s ratio must lie between −1 and 0.5 (exclusive).');
  const ex = a;
  const ey = type === 'rectangular' ? c : (2*b + 2*c - a) / 3;
  const gxy = type === 'rectangular' ? 2*b - a - c : 2*(b-c)/Math.sqrt(3);
  const mean = (ex+ey)/2;
  const r = Math.hypot((ex-ey)/2, gxy/2);
  const principalAngle = r < 1e-12 ? null : deg(Math.atan2(gxy, ex-ey))/2;
  const scale = E*1000/1e6; // GPa -> MPa and με -> dimensionless
  const sx = scale * (ex + nu*ey)/(1-nu*nu);
  const sy = scale * (ey + nu*ex)/(1-nu*nu);
  const txy = scale * gxy/(2*(1+nu));
  const stress = stressAnalysis(sx, sy, txy);
  return {
    type, a,b,c,E,nu, ex,ey,gxy,mean,eps1:mean+r,eps2:mean-r,
    principalAngle, sx,sy,txy,s1:stress.s1,s2:stress.s2,
    principalStressAngle:stress.principalAngle,
    reconstructed: type === 'rectangular' ? [ex,(ex+ey+gxy)/2,ey]
      : [ex,ex/4+3*ey/4+Math.sqrt(3)*gxy/4,ex/4+3*ey/4-Math.sqrt(3)*gxy/4],
  };
}

export const fmt = (n, digits=2) => n===null ? 'Undefined' : Number(n).toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
