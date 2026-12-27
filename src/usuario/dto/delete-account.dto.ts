import { IsString, IsNotEmpty, IsByteLength } from 'class-validator';
export class DeleteAccountDto {
 @IsString() @IsNotEmpty() @IsByteLength(1,72) senha:unknown;
}
