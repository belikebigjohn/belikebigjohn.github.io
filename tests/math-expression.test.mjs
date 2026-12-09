import test from 'node:test';
import assert from 'node:assert/strict';
import {compileExpression} from '../assets/math-expression.mjs';

test('arithmetic, precedence, right-associative powers and signed exponents',()=>{
 for(const [text,value] of [['2+3*4',14],['(2+3)*4',20],['2^3^2',512],['-2^2',-4],['2^-2',.25],['1e-2 + .5',.51]])assert.equal(compileExpression(text)(0,0),value);
});
test('variables, constants, nested functions and all presets',()=>{
 assert.ok(Math.abs(compileExpression('sin(pi/2)+log(e)')(0,0)-2)<1e-12);
 assert.equal(compileExpression('sqrt(abs(x)) + t')(-9,2),5);
 assert.ok(Math.abs(compileExpression('exp(0)+cos(0)+tan(0)')(0,0)-2)<1e-12);
 for(const expression of ['sin(x+t)+sin(3*x-t)/3','2*sin(x)*cos(t)','sin(x^2/3-t)'])assert.ok(Number.isFinite(compileExpression(expression)(.7,.3)));
});
test('malformed or unsupported expressions fail without executing JavaScript',()=>{
 for(const expression of ['', 'sin(', '2x', '2(x)', 'x+', 'sin x', 'x)', 'unknown(x)', 'window.alert(1)', 'constructor(1)', 'sin.constructor(1)', 'x;alert(1)', 'x[0]', '1e999', '('.repeat(40)+'x'+')'.repeat(40), 'x'.repeat(161)])assert.throws(()=>compileExpression(expression),undefined,expression);
});
test('domain gaps remain non-finite for the renderer to skip',()=>{
 assert.equal(compileExpression('1/x')(0,0),Infinity);
 assert.ok(Number.isNaN(compileExpression('sqrt(x)')(-1,0)));
});
