import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class PlaceBookDto {
  @ApiProperty()
  @IsString()
  userBookId!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(10)
  row!: number;

  @ApiPropertyOptional({ description: "Optional horizontal order. If omitted, book is appended to row." })
  @IsOptional()
  @IsInt()
  @Min(1)
  column?: number;

  @ApiPropertyOptional({ default: "spine" })
  @IsOptional()
  @IsString()
  orientation?: "spine" | "cover";
}