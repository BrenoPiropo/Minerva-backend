import { HttpException,HttpStatus } from '@nestjs/common';
import {createHash} from 'crypto';

type Kind='login'|'register';
type Bucket={count:number;until:number};
const WINDOW=60_000;
// Shared by both legacy and current routes through the singleton AuthService.
// Per-process only; a multi-replica deployment needs centralized rate limiting.
export class AuthAttemptLimiter {
 private readonly buckets=new Map<string,Bucket>();
 private nextSweep=0;
 consume(kind:Kind,email:string,ip:string,now=Date.now()){
  if(now>=this.nextSweep){
   for(const [key,value] of this.buckets)if(value.until<=now)this.buckets.delete(key);
   this.nextSweep=now+WINDOW;
  }
  const account=createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
  const keys:[string,number][]=[[kind+':ip:'+ip,kind==='login'?10:30],[kind+':account:'+account,kind==='login'?10:5]];
  for(const [key,limit] of keys){
   const value=this.buckets.get(key);
   if(value&&value.until>now&&value.count>=limit)throw new HttpException('Muitas tentativas. Tente novamente em instantes.',HttpStatus.TOO_MANY_REQUESTS);
  }
  // Bound memory under abuse, without evicting live limits.
  if(this.buckets.size>20_000)throw new HttpException('Muitas tentativas. Tente novamente em instantes.',HttpStatus.TOO_MANY_REQUESTS);
  for(const [key] of keys){
   const value=this.buckets.get(key);
   this.buckets.set(key,value&&value.until>now?{...value,count:value.count+1}:{count:1,until:now+WINDOW});
  }
 }
}
