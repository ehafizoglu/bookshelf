import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class UpdateOwnedBookDto {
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

  @ApiPropertyOptional({ description: "Page count" })
  @IsOptional()
  @IsInt()
  @Min(1)
  pageCount?: number;

  @ApiPropertyOptional({ description: "Optional note about acquisition or placement" })
  @IsOptional()
  @IsString()
  notes?: string;
}
