import {IsEmail,IsString,IsByteLength,Matches,MinLength,MaxLength} from 'class-validator';
export class IssuePasswordResetDto{
 @IsEmail() @MaxLength(254) email:string;
}
export class ResetPasswordDto{
 @IsString() @Matches(/^[a-f0-9]{64}$/) code:string;
 @IsString() @MinLength(8) @IsByteLength(1,72) @Matches(/\S/) senha:string;
}