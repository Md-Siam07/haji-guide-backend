import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, Matches, MaxLength } from 'class-validator';

const normalize = () => Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));

export class RequestOtpDto {
  @ApiProperty({ example: 'name@example.com' })
  @normalize() @IsEmail() @MaxLength(254)
  email: string;
}

export class VerifyOtpDto extends RequestOtpDto {
  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code: string;
}
