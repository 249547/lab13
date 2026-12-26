import { IsString, Length } from 'class-validator';

export class CreateApiOrderDto {
  @IsString()
  @Length(2, 120)
  customer: string;
}
