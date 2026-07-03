import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min
} from "class-validator";

export class CreateBookDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  authors!: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  isbn10?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  isbn13?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  publisher?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  publishedDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  pageCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: "Purchase/acquisition timestamp in ISO format" })
  @IsOptional()
  @IsString()
  acquiredAt?: string;

  @ApiPropertyOptional({ description: "Where the book was acquired" })
  @IsOptional()
  @IsString()
  acquiredFrom?: string;

  @ApiPropertyOptional({ description: "Purchase price" })
  @IsOptional()
  @IsNumber()
  @Min(0)
  acquiredPrice?: number;

  @ApiPropertyOptional({ description: "Optional user note about acquisition or placement" })
  @IsOptional()
  @IsString()
  notes?: string;
}
