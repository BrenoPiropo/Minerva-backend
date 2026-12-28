import {AuthAttemptLimiter} from './auth-attempt-limiter';
describe('AuthAttemptLimiter',()=>{
 it('limits case-insensitive account across addresses and expires',()=>{
  const limiter=new AuthAttemptLimiter();
  for(let i=0;i<10;i++)limiter.consume('login','Test@example.test','ip'+i,100);
  expect(()=>limiter.consume('login','test@example.test','new',100)).toThrow('Muitas tentativas');
  expect(()=>limiter.consume('login','test@example.test','new',60100)).not.toThrow();
 });
 it('limits distinct accounts from one IP and separates registration',()=>{
  const limiter=new AuthAttemptLimiter();
  for(let i=0;i<10;i++)limiter.consume('login',i+'@example.test','ip',100);
  expect(()=>limiter.consume('login','different@example.test','ip',100)).toThrow('Muitas tentativas');
  expect(()=>limiter.consume('register','different@example.test','ip',100)).not.toThrow();
 });
});
