import { Type } from 'class-transformer';
import { IsHexColor, IsInt, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class CreateApiProductDto {
  @IsString()
  @Length(2, 80)
  name: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.5)
  @Max(100000)
  price: number;

  @IsOptional()
  @IsString()
  @Length(10, 500)
  description?: string;

  @IsOptional()
  @IsString()
  @Length(2, 30)
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  stock?: number;

  @IsOptional()
  @IsString()
  @Length(1, 8)
  emoji?: string;

  @IsOptional()
  @IsHexColor()
  color?: string;
}

export class UpdateApiProductDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.5)
  @Max(100000)
  price?: number;

  @IsOptional()
  @IsString()
  @Length(10, 500)
  description?: string;

  @IsOptional()
  @IsString()
  @Length(2, 30)
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  stock?: number;

  @IsOptional()
  @IsString()
  @Length(1, 8)
  emoji?: string;

  @IsOptional()
  @IsHexColor()
  color?: string;
}
